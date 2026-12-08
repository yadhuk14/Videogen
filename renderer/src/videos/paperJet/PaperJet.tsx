// "Paper Glider -> Airliner" (user's script), Theme C progressive build, ~63 s. Kai RIDES the plane the whole time
// (sitting on the paper dart, then in the cockpit). The plane flies through clouds; each fix = red PROBLEM card ->
// part pops in -> yellow FIX card. Colour script: HOOK red (toss + question) -> paper (fixes 1-3: wings, tail,
// control surfaces) -Inky splash-> blue (fixes 4-8: frame, engine, propeller, cockpit, landing gear on a runway)
// -SFX "BIGGER!"-> yellow sunburst (stretch into an airliner, jets, fuel; reveal) -Inky splash-> night (mystery:
// both engines stop) -> "WATCH TO THE END".
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { twoTone } from "../bridge/shade";
import { ToyRig } from "../../toys/rig";
import { blinkAt, mix, GESTURES } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card, easeOutBack } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const PAPERJET_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s4 ? "context" : f < T.s9 ? "turn" : f < T.myst ? "payoff" : "conflict");
const pop = (f: number, at: number, len = 9) => (f < at ? 0 : easeOutBack((f - at) / len));
const sm = (f: number, a: number, len: number) => ss((f - a) / len);

// ---------------- camera: orbit keys around the plane (azimuth from +z toward +x, elevation, distance) ----------------
type Orbit = { f: number; az: number; el: number; d: number; ly: number; lx?: number; fov?: number };
const ORBIT: Orbit[] = [
  { f: 0, az: -0.2, el: 0.35, d: 11, ly: 0.6 }, { f: 100, az: 0.25, el: 0.25, d: 9.5, ly: 0.3 }, { f: T.s1 - 1, az: 0.55, el: 0.3, d: 10, ly: 0.3 },
  { f: T.s1, az: -0.5, el: 0.55, d: 10, ly: 0.2 }, { f: T.s2 - 1, az: -0.25, el: 0.6, d: 10.5, ly: 0.2 },
  { f: T.s2, az: 1.05, el: 0.2, d: 9, ly: 0.4, lx: -0.8 }, { f: T.s3 - 1, az: 0.85, el: 0.25, d: 9, ly: 0.4, lx: -0.8 },
  { f: T.s3, az: -0.35, el: 0.75, d: 10, ly: 0 }, { f: T.s4 - 1, az: -0.15, el: 0.7, d: 10, ly: 0 },
  { f: T.s4, az: 0.45, el: 0.3, d: 9.5, ly: 0.3 }, { f: T.s5 - 1, az: 0.65, el: 0.25, d: 9.5, ly: 0.3 },
  { f: T.s5, az: 0.85, el: 0.2, d: 11, ly: 0.2, lx: 0.6 }, { f: T.s7 - 1, az: 1.0, el: 0.18, d: 11, ly: 0.2, lx: 0.7 },
  { f: T.s7, az: 0.55, el: 0.35, d: 8.5, ly: 0.4, lx: 0.7 }, { f: T.s8 - 1, az: 0.4, el: 0.3, d: 9, ly: 0.4, lx: 0.6 },
  { f: T.s8, az: 0.3, el: 0.12, d: 10, ly: -0.3 }, { f: T.s9 - 1, az: 0.5, el: 0.1, d: 10, ly: -0.2 },
  { f: T.s9, az: 0.35, el: 0.35, d: 13, ly: 0, lx: -0.6 }, { f: T.s10 - 1, az: 0.6, el: 0.3, d: 14, ly: 0, lx: -0.8 },
  { f: T.s10, az: -0.55, el: 0.2, d: 15, ly: 0, lx: -0.8 }, { f: T.myst - 1, az: 0.25, el: 0.25, d: 15.5, ly: 0, lx: -0.8 },
  { f: T.myst, az: 0.7, el: 0.2, d: 12, ly: 0, lx: -0.4 }, { f: T.engines - 4, az: 0.95, el: 0.12, d: 10, ly: -0.3, lx: -0.6 },
  { f: T.total, az: 1.1, el: 0.05, d: 9, ly: -0.6, lx: -0.6 },
];
function camAt(f: number) {
  let i = 0;
  while (i < ORBIT.length - 2 && f >= ORBIT[i + 1].f) i++;
  const a = ORBIT[i], b = ORBIT[i + 1];
  const cut = b.f - a.f <= 1; // consecutive keys at s-1 / s = hard cut (covered by a transition)
  const t = cut ? (f >= b.f ? 1 : 0) : ss((f - a.f) / Math.max(1, b.f - a.f));
  const L = (k: keyof Orbit, def = 0) => lerp((a[k] as number) ?? def, (b[k] as number) ?? def, t);
  const az = L("az"), el = L("el"), d = L("d"), ly = L("ly"), lx = L("lx"), fov = L("fov", 46);
  const look: V3 = [lx, ly, 0];
  return { pos: [lx + d * Math.cos(el) * Math.sin(az), ly + d * Math.sin(el), d * Math.cos(el) * Math.cos(az)] as V3, look, fov };
}

// ---------------- the plane, in parts (nose +x, span z, up y) ----------------
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 32, 20);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const grp = (p: THREE.Object3D, at: V3 = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };

function dartGeo() {
  const N = [2.0, 0, 0], L = [-1.8, 0.16, 1.4], R = [-1.8, 0.16, -1.4], K = [-1.8, -0.5, 0], Cc = [-1.8, 0, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...N, ...L, ...Cc, ...N, ...Cc, ...R, ...N, ...Cc, ...K], 3)); g.computeVertexNormals();
  return g;
}
function arrow(color: string) { // flat 3D arrow along +x, inked by the world pass
  const s = new THREE.Shape(); s.moveTo(0, -0.12); s.lineTo(0.7, -0.12); s.lineTo(0.7, -0.28); s.lineTo(1.1, 0); s.lineTo(0.7, 0.28); s.lineTo(0.7, 0.12); s.lineTo(0, 0.12); s.closePath();
  return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

function buildPlane() {
  const root = new THREE.Group();
  const paperM = lam({ color: "#fffdf6", side: THREE.DoubleSide });
  const white = phong({ color: C.paper, shininess: 50 }), blue = phong({ color: C.blue, shininess: 60 }), red = phong({ color: C.red, shininess: 60 });
  const yellow = lam({ color: C.yellow }), ink = lam({ color: C.ink }), glassC = "#9fd0ff";
  // paper stage
  const paper = grp(root);
  const dart = mesh(dartGeo(), paperM, paper);
  const pTail = grp(paper, [-1.7, 0, 0]);
  const pFin = mesh(BOX, paperM, pTail); pFin.scale.set(0.6, 0.7, 0.02); pFin.position.set(-0.1, 0.4, 0);
  const pStab = mesh(BOX, paperM, pTail); pStab.scale.set(0.5, 0.02, 1.3); pStab.position.set(-0.1, 0.17, 0);
  const pCtrl = grp(paper);
  const flapsP: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const h = grp(pCtrl, [-1.55, 0.15, s * 1.05]); const fl = mesh(BOX, yellow, h); fl.scale.set(0.3, 0.03, 0.8); fl.position.x = -0.15; flapsP.push(h); }
  const pElev = grp(pCtrl, [-1.95, 0.17, 0]); { const e = mesh(BOX, yellow, pElev); e.scale.set(0.22, 0.03, 1.2); e.position.x = -0.11; }
  const pRud = grp(pCtrl, [-1.95, 0.45, 0]); { const r = mesh(BOX, yellow, pRud); r.scale.set(0.2, 0.55, 0.03); r.position.x = -0.1; }
  // frame stage (light aircraft): ribs first, then skin
  const ribs = grp(root);
  for (let i = 0; i < 7; i++) { const r = mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 28), ink, ribs); r.rotation.y = Math.PI / 2; r.position.x = 1.4 - i * 0.55; }
  for (const s of [-1, 1]) { const sp = mesh(BOX, ink, ribs); sp.scale.set(0.05, 0.05, 2.6); sp.position.set(0, -0.05, s * 1.5); }
  const body = grp(root);          // stretches backward in the airliner step (nose stays)
  const fus = mesh(new THREE.CapsuleGeometry(0.45, 3.2, 10, 28), white, body); fus.rotation.z = Math.PI / 2;
  const belly = mesh(new THREE.CapsuleGeometry(0.455, 3.0, 10, 28), red, body); belly.rotation.z = Math.PI / 2; belly.scale.set(1, 1, 0.25); belly.position.y = -0.05;
  const wings = grp(body);
  for (const s of [-1, 1]) {
    const w = mesh(BOX, blue, wings); w.scale.set(1.1, 0.1, 2.6); w.position.set(0, -0.12, s * 1.6); w.rotation.y = s * 0.12;
    const cam = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), blue, wings); cam.scale.set(0.55, 0.12, 1.3); cam.position.set(0.05, -0.07, s * 1.6); cam.rotation.y = s * 0.12;
  }
  const tail = grp(body, [-1.9, 0, 0]);
  { const st = mesh(BOX, red, tail); st.scale.set(0.6, 0.07, 2.0); st.position.y = 0.15; const fn = mesh(BOX, red, tail); fn.scale.set(0.8, 1.05, 0.07); fn.position.set(0, 0.7, 0); fn.rotation.z = -0.3; }
  const ctrl = grp(body);
  const ail: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const h = grp(ctrl, [-0.58, -0.1, s * 2.25]); h.rotation.y = s * 0.12; const a = mesh(BOX, yellow, h); a.scale.set(0.28, 0.06, 1.0); a.position.x = -0.14; ail.push(h); }
  const elev = grp(ctrl, [-2.22, 0.15, 0]); { const e = mesh(BOX, yellow, elev); e.scale.set(0.26, 0.05, 1.9); e.position.x = -0.13; }
  const rud = grp(ctrl, [-2.35, 0.75, 0]); { const r = mesh(BOX, yellow, rud); r.scale.set(0.24, 0.9, 0.05); r.position.x = -0.12; }
  const windows = grp(body);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const w = mesh(BALL, lam({ color: glassC }), windows); w.scale.set(0.08, 0.08, 0.03); w.position.set(0.7 - i * 0.32, 0.16, s * 0.44); }
  const fuelG = grp(body);
  for (const s of [-1, 1]) { const fl = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: C.yellow, toneMapped: false })); fl.scale.set(0.5, 0.12, 2.0); fl.position.set(0.05, -0.06, s * 1.6); fl.layers.set(NOINK); fuelG.add(fl); }
  // nose engine + propeller
  const nose = grp(root, [2.0, 0, 0]);
  const cowl = mesh(CYL, red, nose); cowl.rotation.z = Math.PI / 2; cowl.scale.set(0.44, 0.5, 0.44); cowl.position.x = -0.05;
  const prop = grp(nose, [0.28, 0, 0]);
  const blades = grp(prop);
  for (const s of [-1, 1]) { const b = mesh(BOX, ink, blades); b.scale.set(0.06, 1.3, 0.16); b.position.y = s * 0.62; b.rotation.y = s * 0.3; }
  const spin = mesh(new THREE.ConeGeometry(0.2, 0.35, 24), yellow, prop); spin.rotation.z = -Math.PI / 2; spin.position.x = 0.12;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.y = Math.PI / 2; disc.layers.set(NOINK); prop.add(disc);
  // cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: glassC, transparent: true, opacity: 0.35, shininess: 140, specular: new THREE.Color("#fff"), depthWrite: false }));
  canopy.scale.set(0.75, 0.55, 0.48); canopy.position.set(1.05, 0.32, 0); canopy.layers.set(NOINK); root.add(canopy);
  const canopyRim = mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), ink, root); canopyRim.rotation.x = Math.PI / 2; canopyRim.scale.set(0.75, 0.48, 1); canopyRim.position.set(1.05, 0.33, 0);
  // landing gear
  const gear = grp(root);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[1.5, 0], [-0.1, 0.75], [-0.1, -0.75]] as const) {
    const p = grp(gear, [x, -0.35, z]); legs.push(p);
    const st = mesh(CYL, ink, p); st.scale.set(0.05, 0.55, 0.05); st.position.y = -0.27;
    const wh = mesh(CYL, ink, p); wh.rotation.x = Math.PI / 2; wh.scale.set(0.2, 0.13, 0.2); wh.position.y = -0.6;
    const hb = mesh(CYL, yellow, p); hb.rotation.x = Math.PI / 2; hb.scale.set(0.08, 0.14, 0.08); hb.position.y = -0.6;
  }
  // airliner jets (under the wings) + smooth nose cone
  const jets = grp(body);
  const fans: THREE.Object3D[] = [], smoke: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = grp(jets, [0.35, -0.5, s * 1.45]);
    const nac = mesh(CYL, white, e); nac.rotation.z = Math.PI / 2; nac.scale.set(0.3, 1.1, 0.3);
    const lip = mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 32), red, e); lip.rotation.y = Math.PI / 2; lip.position.x = 0.55;
    const fan = grp(e, [0.5, 0, 0]); fans.push(fan);
    for (let b = 0; b < 8; b++) { const bl = mesh(BOX, ink, fan); bl.scale.set(0.02, 0.48, 0.07); bl.rotation.x = (b / 8) * Math.PI; }
    const py = mesh(BOX, ink, e); py.scale.set(0.6, 0.3, 0.07); py.position.set(-0.05, 0.3, 0);
    for (let k = 0; k < 3; k++) { const p = mesh(BALL, lam({ color: "#9a9a9a" }), e); p.position.set(-0.8 - k * 0.55, 0.1 * k, 0); smoke.push(p); }
  }
  const noseCone = mesh(new THREE.SphereGeometry(0.45, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), white, root); noseCone.rotation.z = -Math.PI / 2; noseCone.position.x = 2.05; noseCone.scale.set(1.6, 1, 1);
  // physics arrows (3D)
  const liftA = arrow(C.red); liftA.rotation.z = Math.PI / 2; liftA.scale.setScalar(1.6); liftA.position.set(0, 0.9, 0); root.add(liftA);
  const airA = [0, 1].map(() => { const a = arrow(C.blue); a.rotation.z = Math.PI; root.add(a); return a; });
  return { root, paper, dart, pTail, pCtrl, flapsP, pElev, pRud, ribs, body, fus, belly, wings, tail, ctrl, ail, elev, rud, windows, fuelG,
    nose, prop, blades, disc, canopy, canopyRim, gear, legs, jets, fans, smoke, noseCone, liftA, airA };
}

const CLOUDS: [number, number, number, number][] = Array.from({ length: 14 }, (_, i) => {
  const r = (k: number) => { const v = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return v - Math.floor(v); };
  return [r(1) * 60 - 30, (r(2) - 0.5) * 14 - 2, -6 - r(3) * 22, 1.2 + r(4) * 2.2];
});

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const clouds = new THREE.Group(); root.add(clouds);
    const cloudList = CLOUDS.map(([x, y, z, s]) => {
      const cl = new THREE.Group(); cl.position.set(x, y, z); cl.scale.setScalar(s); clouds.add(cl);
      for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55], [0.3, 0.4, 0.55]] as const) mesh(BALL, lam({ color: "#ffffff" }), cl).position.set(cx, cy, 0), cl.children[cl.children.length - 1].scale.setScalar(r);
      return cl;
    });
    const near = CLOUDS.slice(0, 6).map(([x, y, , s], i) => { const cl = new THREE.Group(); cl.position.set(x, y * 0.4, 5 + i); cl.scale.setScalar(s * 0.5); clouds.add(cl);
      for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55]] as const) { const b = mesh(BALL, lam({ color: "#ffffff" }), cl); b.position.set(cx, cy, 0); b.scale.setScalar(r); } return cl; });
    const runway = new THREE.Group(); root.add(runway);
    const strip = mesh(BOX, lam({ color: "#4a4f5e" }), runway); strip.scale.set(80, 0.1, 4);
    for (let i = 0; i < 20; i++) { const d = mesh(BOX, lam({ color: C.paper }), runway); d.scale.set(1.6, 0.02, 0.2); d.position.set(-40 + i * 4, 0.06, 0); }
    const grass = mesh(BOX, lam({ color: "#5fae5a" }), runway); grass.scale.set(80, 0.08, 40); grass.position.y = -0.06;
    const burst = buildSunburst([-1, 0, -18], 30);
    root.add(burst.root);
    const plane = buildPlane(); root.add(plane.root);
    const kai = new ToyRig(KAI); plane.root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, clouds, cloudList, near, runway, burst, plane, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), P = W.plane;

  // ---- flight path: toss & glide (hook), cruise, runway landing (step 8) ----
  const land = f >= T.s8 && f < T.s9;
  const touch = T.gear + 18;
  let py = 0.15 * Math.sin(t * 1.2), roll = 0.05 * Math.sin(t * 0.9), pitch = 0;
  if (f < T.q) { const u = clamp(f / 90); py = lerp(-2.5, 0.6, ss(clamp(f / 20))) - 1.6 * ss(clamp((f - 30) / 80)); pitch = lerp(0.35, -0.12, u); }
  else if (f < T.s1) { py = lerp(-1.0, 0, sm(f, T.q, 40)); }
  if (beat === "context" && f < T.wings + 6) { py -= 0.9 * sm(f, T.s1 + 10, 50); pitch = -0.15 * sm(f, T.s1 + 10, 30); } // "falls too quickly"
  if (beat === "context" && f >= T.wings + 6 && f < T.s2) py = lerp(-0.9, 0, sm(f, T.wings + 6, 30));
  const wob = f >= T.s2 && f < T.tail + 8 ? 1 : f >= T.tail + 8 && f < T.tail + 30 ? 1 - sm(f, T.tail + 8, 22) : 0;  // "keeps wobbling"
  roll += 0.35 * wob * Math.sin(t * 7); pitch += 0.18 * wob * Math.sin(t * 5.3 + 1);
  if (f >= T.s3 && f < T.s4) { const turnU = Math.sin(clamp((f - T.control - 6) / 30) * Math.PI); roll += 0.45 * turnU; }
  let runwayY = -40;
  if (land) {
    const down = sm(f, T.s8, touch - T.s8), up = sm(f, T.s9 - 22, 22);
    runwayY = lerp(-8, -1.32, down);                     // ground rises into view; plane's wheels meet it
    py = 0; pitch = 0.08 * (1 - down) - 0.05 * up; runwayY -= 6 * up * up;
  }
  if (beat === "conflict") { const dead = sm(f, T.stop, 40); pitch = -0.12 * dead; py = -0.6 * dead + 0.05 * Math.sin(t * 2) * (1 - dead); roll = 0.04 * Math.sin(t * 0.7); }
  P.root.position.set(0, py, 0); P.root.rotation.set(roll, 0, pitch);

  // ---- world motion: clouds stream past (speed grows with the plane) ----
  const speed = f < T.s5 ? 0.12 : f < T.s9 ? 0.22 : 0.4;
  const dist = f * speed + (f > T.s5 ? (f - T.s5) * 0.1 : 0) + (f > T.s9 ? (f - T.s9) * 0.18 : 0);
  W.cloudList.forEach((cl, i) => { const x0 = CLOUDS[i][0]; cl.position.x = ((x0 - dist + 30) % 60 + 60) % 60 - 30; cl.visible = !land; });
  W.near.forEach((cl, i) => { const x0 = CLOUDS[i][0]; cl.position.x = ((x0 * 0.6 - dist * 2.2 + 20) % 40 + 40) % 40 - 20; cl.visible = !land && beat !== "conflict"; });
  W.runway.visible = land; W.runway.position.set(((-dist * 3) % 4), runwayY, 0);
  W.burst.root.visible = beat === "payoff"; W.burst.rays.rotation.z = -f * 0.003;

  // ---- parts per fix ----
  const frameOn = sm(f, T.frame - 4, 16);                 // paper -> frame swap
  P.paper.visible = frameOn < 1; P.paper.scale.setScalar(1 - 0.999 * frameOn);
  P.dart.scale.set(1, 1, lerp(1, 1.55, sm(f, T.wings, 14)));
  P.pTail.scale.setScalar(pop(f, T.tail)); P.pTail.visible = f >= T.tail;
  P.pCtrl.visible = f >= T.control - 2; P.pCtrl.scale.setScalar(pop(f, T.control - 2));
  P.ribs.visible = f >= T.replace && f < T.frame + 30; P.ribs.scale.setScalar(pop(f, T.replace));
  const fly = f >= T.frame - 4;
  P.body.visible = fly; P.body.scale.set(1, 1, 1);
  P.fus.scale.setScalar(fly ? frameOn : 0); P.belly.scale.set(frameOn, frameOn, 0.25 * frameOn);
  P.wings.scale.setScalar(frameOn); P.tail.scale.setScalar(frameOn); P.ctrl.scale.setScalar(frameOn);
  // control-surface demo on the paper plane (step 3) and later on the frame plane
  const wig = Math.sin(t * 9) * (f >= T.control && f < T.s4 ? 1 : 0);
  P.flapsP[0].rotation.z = 0.5 * wig; P.flapsP[1].rotation.z = -0.5 * wig; P.pElev.rotation.z = 0.4 * wig; P.pRud.rotation.y = 0.4 * wig;
  P.ail[0].rotation.z = 0.12 * Math.sin(t * 2); P.ail[1].rotation.z = -0.12 * Math.sin(t * 2);
  // engine + propeller (props retire when the jets arrive)
  const jetOn = sm(f, T.aero, 18);
  P.nose.visible = f >= T.engine - 2 && jetOn < 1; P.nose.scale.setScalar(pop(f, T.engine - 2) * (1 - jetOn));
  P.prop.visible = f >= T.prop - 2 && jetOn < 0.5; P.prop.scale.setScalar(pop(f, T.prop - 2));
  P.blades.rotation.x = f >= T.prop ? (f - T.prop) * lerp(0.2, 1.1, clamp((f - T.prop) / 25)) : 0;
  P.disc.visible = f >= T.prop + 18;
  P.noseCone.visible = false; P.noseCone.scale.set(1.6 * jetOn, jetOn, jetOn);
  // cockpit
  const cpk = pop(f, T.cockpit - 2);
  P.canopy.visible = P.canopyRim.visible = f >= T.cockpit - 2; P.canopy.scale.set(0.75 * cpk, 0.55 * cpk, 0.48 * cpk); P.canopyRim.scale.set(0.75 * cpk, 0.48 * cpk, 1);
  // gear (down for the landing, retracted on climb-out, down again on the airliner reveal)
  const gearDown = land ? sm(f, T.gear - 4, 10) * (1 - sm(f, T.s9 - 12, 10)) : 0;
  P.gear.visible = gearDown > 0.01; for (const g of P.legs) g.rotation.z = lerp(-1.5, 0, gearDown);
  // airliner: stretch body backward, windows, jets, fuel glow
  const grow = sm(f, T.bigger, 34);
  const stretch = 1 + 0.9 * grow;
  P.fus.scale.set(frameOn * (1 + 0.12 * grow), frameOn * stretch, frameOn * (1 + 0.12 * grow)); P.fus.position.x = -1.6 * (stretch - 1);
  P.belly.scale.set(frameOn * (1 + 0.12 * grow), frameOn * stretch, 0.25 * frameOn); P.belly.position.x = -1.6 * (stretch - 1);
  P.tail.position.x = -1.9 - 3.2 * (stretch - 1); P.elev.position.x = -2.22 - 3.2 * (stretch - 1); P.rud.position.x = -2.35 - 3.2 * (stretch - 1);
  P.wings.position.x = -0.9 * grow; P.wings.scale.set(frameOn * (1 + 0.3 * grow), frameOn, frameOn * (1 + 0.45 * grow));
  P.tail.scale.setScalar(frameOn * (1 + 0.35 * grow));
  P.windows.visible = grow > 0.05; P.windows.scale.set(stretch, 1, 1 + 0.12 * grow); P.windows.position.x = 0.3 * grow;
  P.ribs.scale.setScalar(f >= T.strengthen && f < T.strengthen + 30 ? 1 + 0.6 * grow : pop(f, T.replace));
  if (f >= T.strengthen && f < T.strengthen + 30) { P.ribs.visible = true; P.ribs.scale.set(stretch, 1.12, 1.12); P.ribs.position.x = -1.6 * (stretch - 1) * 0.5; }
  P.jets.visible = jetOn > 0; P.jets.scale.setScalar(jetOn); P.jets.position.x = -0.9 * grow;
  P.fuelG.visible = f >= T.fuel - 2 && f < T.s10 + 10; P.fuelG.position.x = -0.9 * grow; P.fuelG.scale.set(1, 1, 1.45 * pop(f, T.fuel - 2));
  // jets spin... until both engines stop (mystery)
  const fanSpeed = beat === "conflict" ? 0.9 * (1 - sm(f, T.stop - 6, 30)) : 0.9;
  for (const fan of P.fans) fan.rotation.x = f * fanSpeed;
  P.smoke.forEach((s, i) => { const k = i % 3, on = f >= T.stop + k * 4; s.visible = beat === "conflict" && on; const u = ((f - T.stop - k * 4) % 30) / 30; s.scale.setScalar(0.18 + 0.3 * u); s.position.x = -0.8 - k * 0.55 - 1.2 * u; });
  // physics arrows
  P.liftA.visible = f >= T.lift - 6 && f < T.s2; P.liftA.scale.setScalar(1.6 * pop(f, T.lift - 6)); P.liftA.position.set(-0.2, 0.9 + 0.1 * Math.sin(t * 6), 1.2);
  P.airA.forEach((a, i) => { a.visible = f >= T.push && f < T.s7; const u = ((f - T.push + i * 15) % 30) / 30; a.position.set(1.6 - 3.2 * u, -0.05 + (i ? 0.55 : -0.55), 0.3); a.scale.setScalar(0.9 * pop(f, T.push + i * 4)); });

  // ---- Kai: rides on top of the paper/frame plane; slides into the cockpit when it is built ----
  const inCock = sm(f, T.cockpit + 4, 16);
  const cheer = (f >= T.lift && f < T.lift + 14) || (f >= T.modern && f < T.modern + 50) || (f >= T.s10 && f < T.s10 + 20);
  const panic = beat === "conflict" && f >= T.stop - 4;
  const shock = (f >= T.s1 + 10 && f < T.wings) || (f >= T.s2 && f < T.tail + 6);
  const ride: V3 = f < T.frame ? [-0.35, 0.14, 0] : [-0.2, 0.42, 0];
  const seat: V3 = [1.0, -0.12, 0];
  const kp = [lerp(ride[0], seat[0], inCock), lerp(ride[1], seat[1], inCock), 0];
  W.kai.root.position.set(kp[0] + 0.3 * grow * 0 + 0, kp[1], kp[2]); W.kai.root.rotation.set(0, Math.PI / 2, 0); W.kai.root.scale.setScalar(0.62);
  const arms = cheer ? { armL: [0.3, 2.3, 0.4] as [number, number, number], armR: [0.3, 2.3, 0.4] as [number, number, number] }
    : panic ? { armL: [0.6, 0.5, 2.3] as [number, number, number], armR: [0.6, 0.5, 2.3] as [number, number, number], headTilt: 0.12 * Math.sin(t * 20) }
      : f % 160 < 70 ? { armR: [1.45, 0.1, 0.05] as [number, number, number] } : { armL: [0.6, 0.15, 0.4] as [number, number, number], armR: [0.6, 0.15, 0.4] as [number, number, number] };
  W.kai.pose(mix(GESTURES.sit, arms, { headYaw: 0.5 + 0.15 * Math.sin(t * 0.8), wind: t * 9, lean: -0.05 },
    { expr: panic ? "panic" : cheer ? "victory" : shock ? "shock" : f >= T.myst ? "focused" : "grin", blink: blinkAt(fc, 2) }));

  // ---- camera + look ----
  const c = camAt(f);
  const k = kick(f, T.wings, 0.04) + kick(f, T.tail, 0.04) + kick(f, T.frame, 0.05) + kick(f, T.engine, 0.05) + kick(f, touch, 0.08) + kick(f, T.stop, 0.06);
  c.pos = [c.pos[0], c.pos[1] + k + py * 0.6, c.pos[2]]; c.look = [c.look[0], c.look[1] + py * 0.8, c.look[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "turn" ? -0.03 : 0) + k * 0.4 + roll * 0.15);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.4, 0.9, 0.5], 9 + 6 * grow);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

// ---------------- 2D: problem (red) -> fix (yellow) cards ----------------
type Fix = { prob: string; probAt: number; fix: string; fixAt: number; end: number };
const FIXES: Fix[] = [
  { prob: "FALLS TOO FAST", probAt: T.s1 + 12, fix: "BIGGER WINGS", fixAt: T.wings, end: T.s2 },
  { prob: "WOBBLES", probAt: T.wobble, fix: "+ TAIL", fixAt: T.tail, end: T.s3 },
  { prob: "CAN'T TURN", probAt: T.s3 + 8, fix: "+ CONTROL SURFACES", fixAt: T.control, end: T.s4 },
  { prob: "TOO WEAK", probAt: T.s4 + 14, fix: "LIGHT FRAME", fixAt: T.frame, end: T.s5 },
  { prob: "NO POWER", probAt: T.s5 + 6, fix: "+ ENGINE", fixAt: T.engine, end: T.s6 },
  { prob: "NEEDS PUSH", probAt: T.s6 + 30, fix: "+ PROPELLER", fixAt: T.prop, end: T.s7 },
  { prob: "NO PILOT SEAT", probAt: T.s7 + 30, fix: "+ COCKPIT", fixAt: T.cockpit, end: T.s8 },
  { prob: "CAN'T LAND", probAt: T.s8 + 22, fix: "+ LANDING GEAR", fixAt: T.gear, end: T.s9 },
];
const FixCards: React.FC<{ f: number }> = ({ f }) => {
  const i = FIXES.findIndex((x) => f >= x.probAt && f < x.end);
  if (i < 0) return null;
  const x = FIXES[i], fixed = f >= x.fixAt;
  return (
    <>
      <Card x={540} y={210} text={`FIX #${i + 1}`} size={70} bg={C.ink} color={C.paper} rot={-3} t={(f - x.probAt) / 7} />
      {!fixed && <Card x={540} y={380} text={`✗ ${x.prob}`} size={88} bg={C.red} color={C.paper} rot={3} t={(f - x.probAt - 3) / 7} />}
      {fixed && <Card x={540} y={380} text={`✓ ${x.fix}`} size={88} bg={C.yellow} rot={-3} t={(f - x.fixAt) / 7} />}
    </>
  );
};
const LATE: { text: string; at: number; end: number; bg: string; color?: string }[] = [
  { text: "STRONGER", at: T.strengthen, end: T.aero, bg: C.paper },
  { text: "SLEEKER", at: T.aero, end: T.fuel, bg: C.paper },
  { text: "+ FUEL", at: T.fuel, end: T.s10, bg: C.yellow },
  { text: "HUNDREDS OF\nPASSENGERS", at: T.hundreds - 6, end: T.myst, bg: C.yellow },
];

export const PaperJet: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  const late = LATE.find((x) => f >= x.at && f < x.end);
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 46, near: 0.1, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {f >= T.q + 20 && f < T.s1 - 6 && <Card x={540} y={330} text={"PAPER ➜ AIRLINER?"} size={92} bg={C.paper} rot={-3} t={(f - T.q - 20) / 8} />}
      <FixCards f={f} />
      {late && <Card x={540} y={330} text={late.text} size={96} bg={late.bg} rot={-3} t={(f - late.at) / 7} />}
      <SfxPop f={f} text="LIFT!" at={T.lift} len={12} x={800} y={600} w={480} rot={6} />
      <SfxPop f={f} text="VROOM!" at={T.prop + 10} len={16} x={760} y={620} w={520} rot={-6} />
      <SfxPop f={f} text="TOUCHDOWN!" at={T.gear + 18} len={18} x={560} y={620} w={680} rot={-4} />
      {beat === "conflict" && f >= T.stop - 2 && f < T.watch && <Card x={540} y={360} text={"BOTH ENGINES:\nOFF"} size={100} bg={C.red} color={C.paper} rot={3} t={(f - T.stop + 2) / 7} />}
      {beat === "conflict" && f >= T.myst + 4 && f < T.stop - 2 && <Card x={540} y={330} text={"THE MYSTERY…"} size={100} bg={C.paper} rot={-3} t={(f - T.myst - 4) / 7} />}
      {f >= T.watch - 2 && <Card x={540} y={760} text={"WATCH TO\nTHE END 👀"} size={120} bg={C.yellow} rot={-4} t={(f - T.watch + 2) / 8} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s4 - 8 && f < T.s4 + 6) || (f >= T.myst - 8 && f < T.myst + 6)} y={1290} />
      <SfxSmash f={f} text="FIX IT!" at={T.s1} />
      <InkySplash f={f} at={T.s4} />
      <SfxSmash f={f} text="BIGGER!" at={T.s9} />
      <InkySplash f={f} at={T.myst} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

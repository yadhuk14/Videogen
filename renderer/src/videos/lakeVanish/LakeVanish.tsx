// "The lake that vanished in 3 hours" (Lake Peigneur, Louisiana, 1980; true story, ~22 s). Theme C.
// One lake set (water, oil rig, 11 barges, tugboat, canal, Jefferson Island house) over a salt mine (pillars, miners).
// Colour script: HOOK red (flash-forward: whirlpool swallowing the rig, Kai on the shore) -SFX "1980"-> paper (calm lake,
// rig drilling, drill stuck, dive under: salt mine) -Inky splash-> night (water pours into the mine, the hole grows,
// rise up: whirlpool swallows rig + barges + tug) -SFX "GLUG!"-> blue (lake gone: muddy crater, canal flows backwards
// into a waterfall) -Inky splash-> yellow sunburst (every miner got out alive).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig, ToyOutfit } from "../../toys/rig";
import { blinkAt, mix, GESTURES, walk } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card } from "../../theme/kit";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, flat, noInk, camCut, canvasTex, arrow, cloud } from "../../theme/build";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const LAKEVANISH_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const LR = 21.5;                     // lake radius
const MINE_Y = -14, CEIL_Y = -8;     // salt mine floor / ceiling
const X1 = 600;                      // payoff stage
const UP0 = T.salt - 1, UP1 = T.bigger + 14;   // underground window
const WHIRL0 = T.bigger + 10;

const K: Key[] = [
  { f: 0, pos: [4.0, 6.5, 34], look: [0, -1.0, 4], fov: 44 },
  { f: T.s1 - 1, pos: [3.2, 6.0, 31], look: [0, -1.2, 3], fov: 44 },
  { f: T.s1, pos: [-7, 4.5, 30], look: [0, 1.6, 0], fov: 42 },
  { f: T.stuck - 4, pos: [-4, 3.5, 20], look: [0, 2.2, 0], fov: 42 },
  { f: T.salt - 10, pos: [-2.5, 3.0, 13], look: [0, 0.5, 0], fov: 42 },
  { f: T.salt + 8, pos: [2.5, -12.2, 11], look: [0.5, -12.0, 2], fov: 44 },
  { f: T.s2 - 1, pos: [2.0, -12.2, 11.5], look: [0.5, -11.9, 2], fov: 44 },
  { f: T.s2, pos: [4.5, -12.4, 13], look: [0, -11.2, 0], fov: 46 },
  { f: T.bigger, pos: [3.5, -12.2, 12.5], look: [0, -11.0, 0], fov: 46 },
  { f: T.bigger + 22, pos: [5, -2, 18], look: [0, -1, 0], fov: 44 },
  { f: T.whirl, pos: [7, 10, 28], look: [0, -1.5, 0], fov: 44 },
  { f: T.eleven, pos: [5, 12, 24], look: [0, -2, 0], fov: 44 },
  { f: T.s3 - 1, pos: [3, 14, 22], look: [0, -2.5, 0], fov: 44 },
  { f: T.s3, pos: [-34, 6, 16], look: [-16, -1.5, 0], fov: 44 },
  { f: T.canal, pos: [-28.5, 2.6, 7.0], look: [-21.5, -0.4, 0], fov: 44 },
  { f: T.s4 - 1, pos: [-29.5, 3.4, 8.5], look: [-21, -0.6, 0], fov: 44 },
  { f: T.s4, pos: [X1 + 0.3, 1.5, 6.4], look: [X1, 1.1, 0], fov: 42 },
  { f: T.total, pos: [X1 - 0.2, 1.4, 5.6], look: [X1, 1.1, 0], fov: 42 },
];

const MINER: ToyOutfit[] = [0, 1, 2].map((i) => cast({ jacket: ["#e07a2c", C.red, "#e07a2c"][i], pants: C.blue, boots: C.ink, hat: "cap", cap: C.yellow, skin: ["#f5c9a0", "#c99067", "#ecd0b6"][i], build: i === 1 ? "stout" : undefined, moustache: i === 2 ? "#4a3020" : undefined }));

const swirlTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#2f86d6"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 10;
  for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 3 + (k / 6) * Math.PI * 2, r = 10 + i * 2.1; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } g.stroke(); }
});
const waveTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#3a8fd6"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 6;
  for (let i = 0; i < 18; i++) { const x = rnd(i, 1) * 512, y = rnd(i, 2) * 512; g.beginPath(); g.arc(x, y, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
}, [6, 6]);
const stripeTex = () => canvasTex(128, 512, (g) => { g.fillStyle = "#2f86d6"; g.fillRect(0, 0, 128, 512); g.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 8; i++) g.fillRect(10 + rnd(i, 3) * 90, i * 64, 12, 40); }, [3, 2]);

function buildLake(root: THREE.Object3D) {
  const set = grp(root);
  const land = mesh(new THREE.RingGeometry(LR, 120, 96, 1), lam({ color: "#6fbf5a", side: THREE.DoubleSide }), set); land.rotation.x = -Math.PI / 2;
  const bedPts = [[0.01, -9], [3, -8.5], [5.5, -3], [7, -2.0], [16, -1.6], [20, -1.0], [LR, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const bed = mesh(new THREE.LatheGeometry(bedPts, 96), lam({ color: "#7a5a3a", side: THREE.DoubleSide }), set);
  const water = mesh(new THREE.RingGeometry(0.01, LR + 0.3, 96, 1), lam({ map: waveTex() }), set); water.rotation.x = -Math.PI / 2; water.position.y = -0.15;
  const funnelG = new THREE.ConeGeometry(1, 1, 64, 1, true); funnelG.rotateX(Math.PI); funnelG.translate(0, -0.5, 0);
  const funnel = mesh(funnelG, lam({ map: swirlTex(), side: THREE.DoubleSide }), set);
  // canal (to the -x side) with flow arrows + waterfall into the crater
  const canal = mesh(BOX, lam({ map: waveTex() }), set); canal.scale.set(60, 0.1, 3.2); canal.position.set(-LR - 29.5, -0.02, 0);
  const canalArrows = Array.from({ length: 6 }, () => { const a = arrow(C.paper, 0.02); a.rotation.x = -Math.PI / 2; a.rotation.z = -Math.PI / 2; a.scale.setScalar(1.6); noInk(a); set.add(a); return a; });
  const fallG = new THREE.PlaneGeometry(3.2, 1); const fall = noInk(new THREE.Mesh(fallG, new THREE.MeshBasicMaterial({ map: stripeTex(), toneMapped: false, side: THREE.DoubleSide }))); set.add(fall);
  const splash = Array.from({ length: 8 }, () => mesh(BALL, lam({ color: "#ffffff" }), set));
  // Jefferson Island: a hill with a house and trees behind the lake
  const isl = grp(set, [-6, 0, -30]);
  { const h = mesh(BALL, lam({ color: "#5aa64a" }), isl); h.scale.set(14, 3.5, 7); h.position.y = -1.2;
    const hs = mesh(BOX, lam({ color: "#f3dfb4" }), isl); hs.scale.set(3.2, 2.2, 2.4); hs.position.set(0, 3.0, 0);
    const rf = mesh(new THREE.ConeGeometry(2.6, 1.4, 4), lam({ color: C.red }), isl); rf.rotation.y = Math.PI / 4; rf.position.set(0, 4.8, 0); rf.scale.set(1, 1, 0.8);
    for (let i = 0; i < 7; i++) { const t = grp(isl, [-9 + i * 3 + rnd(i, 1), 1, (rnd(i, 2) - 0.5) * 3]); const tr = mesh(CYL, lam({ color: "#7a4a2a" }), t); tr.scale.set(0.25, 1.4, 0.25); tr.position.y = 0.7; const cr = mesh(new THREE.ConeGeometry(1.2, 2.8, 10), lam({ color: "#3f8f4a" }), t); cr.position.y = 2.6; } }
  for (let i = 0; i < 6; i++) cloud(set, [(rnd(i, 4) - 0.5) * 80, 16 + rnd(i, 5) * 8, -50 - rnd(i, 6) * 20], 4 + rnd(i, 7) * 3);
  // oil rig
  const rig = grp(set);
  { const deck = mesh(BOX, lam({ color: "#7a7a7a" }), rig); deck.scale.set(4, 0.5, 4); deck.position.y = 1.2;
    for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) { const l = mesh(CYL, lam({ color: C.ink }), rig); l.scale.set(0.15, 3, 0.15); l.position.set(x, -0.2, z); }
    const der = mesh(new THREE.ConeGeometry(1.4, 6, 4, 1, true), lam({ color: C.red, side: THREE.DoubleSide }), rig); der.rotation.y = Math.PI / 4; der.position.y = 4.4;
    const cab = mesh(BOX, lam({ color: C.paper }), rig); cab.scale.set(1.4, 1.0, 1.2); cab.position.set(1.1, 1.95, 1.1); }
  const pipe = grp(rig); { const p = mesh(CYL, lam({ color: "#9a9a9a" }), pipe); p.scale.set(0.12, 9.5, 0.12); p.position.y = -3.3; const bit = mesh(new THREE.ConeGeometry(0.3, 0.7, 12), lam({ color: C.yellow }), pipe); bit.rotation.x = Math.PI; bit.position.y = -8.4; }
  // 11 barges + tugboat
  const barges = Array.from({ length: 11 }, (_, i) => {
    const b = grp(set); const hull = mesh(BOX, lam({ color: i % 2 ? "#8a5a3a" : "#6e4a30" }), b); hull.scale.set(3.0, 0.6, 1.3); hull.position.y = 0.1;
    const load = mesh(BOX, lam({ color: i % 3 ? C.blue : C.yellow }), b); load.scale.set(1.8, 0.5, 1.0); load.position.y = 0.65;
    return { b, a0: (i / 11) * Math.PI * 2 + 0.3, r0: 8 + (i % 3) * 3.2 };
  });
  const tug = grp(set); { const h = mesh(BOX, lam({ color: C.red }), tug); h.scale.set(2.2, 0.7, 1.1); h.position.y = 0.15; const c = mesh(BOX, lam({ color: C.paper }), tug); c.scale.set(0.9, 0.8, 0.8); c.position.set(-0.2, 0.85, 0); const st = mesh(CYL, lam({ color: C.ink }), tug); st.scale.set(0.15, 0.6, 0.15); st.position.set(-0.2, 1.5, 0); }
  return { set, bed, water, funnel, canal, canalArrows, fall, splash, rig, pipe, barges, tug };
}

function buildMine(root: THREE.Object3D) {
  const set = grp(root);
  const salt = "#efe8da";
  const floor = mesh(BOX, lam({ color: "#d9cfbd" }), set); floor.scale.set(60, 0.4, 60); floor.position.y = MINE_Y - 0.2;
  const ceil = mesh(BOX, lam({ color: "#e2d8c4" }), set); ceil.scale.set(60, 0.6, 60); ceil.position.y = CEIL_Y + 0.3;
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 1; z++) { if (x === 0 && z === 0) continue; const p = mesh(BOX, lam({ color: salt }), set); p.scale.set(2.6, CEIL_Y - MINE_Y, 2.6); p.position.set(x * 6.5, (CEIL_Y + MINE_Y) / 2, z * 6.5); }
  const hole = mesh(new THREE.CircleGeometry(1, 48), flat(C.ink), set); hole.rotation.x = Math.PI / 2; hole.position.y = CEIL_Y - 0.02;
  const jet = mesh(CYL, phong({ color: "#2f86d6", shininess: 80 }), set);
  const pool = mesh(new THREE.CircleGeometry(1, 64), phong({ color: "#2f86d6", shininess: 80 }), set); pool.rotation.x = -Math.PI / 2;
  const foam = Array.from({ length: 10 }, () => mesh(BALL, lam({ color: "#ffffff" }), set));
  const lamps = [-1, 1].map((s) => { const l = mesh(BALL, flat(C.yellow), set); l.scale.setScalar(0.25); l.position.set(s * 4, CEIL_Y - 0.4, 3); return l; });
  const miners = MINER.map((o, i) => { const r = new ToyRig(o); r.root.scale.setScalar(0.95); set.add(r.root); return { r, x0: [-2.2, 1.8, 3.6][i], z0: [3.2, 4.0, 2.4][i] }; });
  return { set, ceil, hole, jet, pool, foam, lamps, miners };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [X1, 0, 0]);
  const burst = buildSunburst([X1, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const miners = MINER.map((o, i) => { const r = new ToyRig(o); r.root.position.set([-1.5, 1.5, -0.6][i], 0, [-0.4, -0.4, -1.2][i]); r.root.rotation.y = [0.35, -0.35, 0.1][i]; r.root.scale.setScalar(0.9); st.add(r.root); return r; });
  return { st, burst, miners };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const lake = buildLake(root), mine = buildMine(root), stage = buildStage(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, lake, mine, stage, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), L = W.lake, M = W.mine, S = W.stage;
  const under = f >= UP0 && f < UP1;
  L.set.visible = !under && beat !== "payoff"; M.set.visible = under; S.st.visible = S.burst.root.visible = beat === "payoff";

  // ---- whirlpool progress: hook = flash-forward state; conflict = it forms and swallows everything ----
  const sw = beat === "hook" ? 0.45 + 0.1 * (f / T.s1) : beat === "conflict" ? clamp((f - WHIRL0) / (T.s3 - 8 - WHIRL0)) : beat === "turn" ? 1 : 0;
  const funR = beat === "hook" ? 9 : beat === "conflict" ? 11 * ss(clamp((f - WHIRL0) / 50)) : 0;
  const funD = funR * 0.9;
  L.funnel.visible = funR > 0.05 && beat !== "turn"; L.funnel.scale.set(funR, funD, funR); L.funnel.position.y = -0.12 - 1.3 * (beat === "conflict" ? sm(f, T.eleven + 10, T.s3 - T.eleven - 14) : 0); L.funnel.rotation.y = -t * 2.2;
  // water: calm, then drains at the end of the conflict; gone in the turn
  const drain = beat === "conflict" ? sm(f, T.eleven + 10, T.s3 - T.eleven - 14) : beat === "turn" ? 1 : 0;
  const inner = Math.max(0.01, Math.round(funR * 0.98 * 10) / 10);
  if ((L.water.userData.inner ?? -1) !== inner) { L.water.geometry.dispose(); L.water.geometry = new THREE.RingGeometry(inner, LR + 0.3, 96, 1); L.water.userData.inner = inner; }
  L.water.visible = drain < 0.98; L.water.position.y = -0.15 - 1.3 * drain; L.water.scale.setScalar(1 - 0.25 * drain);
  ((L.water.material as THREE.MeshLambertMaterial).map as THREE.Texture).offset.set(t * 0.01, t * 0.015);
  // rig: drilling (pipe spins), stuck (shakes), then tilts and sinks into the whirlpool
  const stuck = beat === "context" && f >= T.stuck ? Math.sin(f * 2.3) * 0.03 * (1 - sm(f, T.stuck + 20, 10)) : 0;
  L.pipe.rotation.y = beat === "context" && f < T.stuck ? f * 0.5 : 0;
  const rigSink = beat === "hook" ? 0.35 + 0.15 * (f / T.s1) : beat === "conflict" ? sm(f, T.whirl, 40) : beat === "turn" ? 1 : 0;
  L.rig.visible = rigSink < 0.99; L.rig.position.set(0.8 * rigSink, -9 * rigSink * rigSink, 0); L.rig.rotation.set(0.7 * rigSink + stuck, t * 1.5 * rigSink, 0.5 * rigSink + stuck);
  // barges + tug spiral in
  const spiral = (a0: number, r0: number, delay: number) => {
    const p = beat === "hook" ? clamp(0.55 - delay * 0.02) : beat === "conflict" ? clamp((f - T.eleven + 26 - delay * 2.2) / 50) : beat === "turn" ? 1 : 0;
    const r = r0 * (1 - p), a = a0 + p * 4 + (p > 0 ? t * 0.6 * p : 0);
    return { pos: [Math.cos(a) * r, -0.05 - (r < 4 ? (4 - r) * 1.6 : 0), Math.sin(a) * r] as V3, yaw: -a, p };
  };
  L.barges.forEach((b, i) => { const s = spiral(b.a0, b.r0, i); b.b.position.set(...s.pos); b.b.rotation.set(0.4 * s.p, s.yaw, 0.3 * s.p); b.b.visible = s.p < 0.97; });
  { const s = spiral(2.2, 14, 12); L.tug.position.set(...s.pos); L.tug.rotation.set(0.3 * s.p, s.yaw, 0.2 * s.p); L.tug.visible = s.p < 0.97; }
  // turn: canal flows backwards + waterfall
  const back = beat === "turn";
  L.canalArrows.forEach((a, i) => { a.visible = back && f >= T.canal - 6; const u = ((fc * 0.02 + i / 6) % 1); a.position.set(-LR - 28 + 26 * u, 0.06, 0); });
  L.fall.visible = back; L.fall.position.set(-LR + 0.9, -0.55, 0); L.fall.rotation.set(0, Math.PI / 2, 0.0); L.fall.scale.set(1, 1.6, 1); L.fall.rotation.z = 0;
  ((L.fall.material as THREE.MeshBasicMaterial).map as THREE.Texture).offset.y = t * 1.2;
  L.splash.forEach((b, i) => { b.visible = back; const u = ((fc * 0.05 + i / 8) % 1); b.position.set(-LR + 2 + u * 1.5, -1.0 + Math.sin(u * Math.PI) * 0.8, (rnd(i, 3) - 0.5) * 2.6); b.scale.setScalar(0.3 + 0.2 * rnd(i, 4)); });
  // mine: water pours in through the drill hole; the hole grows; miners run for the exit
  const pour = beat === "conflict" ? sm(f, T.s2, 14) : 0;
  const grow = beat === "conflict" ? lerp(0.35, 2.4, sm(f, T.s2 + 10, T.bigger - T.s2)) : 0.25;
  M.hole.scale.setScalar(grow); M.jet.visible = pour > 0.01; M.jet.scale.set(grow * 0.9, (CEIL_Y - MINE_Y) * pour, grow * 0.9); M.jet.position.y = CEIL_Y - (CEIL_Y - MINE_Y) * pour / 2;
  const poolR = beat === "conflict" ? 1 + 14 * sm(f, T.s2 + 10, 70) : 0;
  M.pool.visible = poolR > 0.1; M.pool.scale.setScalar(poolR); M.pool.position.y = MINE_Y + 0.05;
  M.foam.forEach((b, i) => { b.visible = pour > 0.5; const a = (i / 10) * Math.PI * 2 + t; b.position.set(Math.cos(a) * grow * 1.1, MINE_Y + 0.3 + 0.2 * Math.sin(t * 9 + i), Math.sin(a) * grow * 1.1); b.scale.setScalar(0.35 + 0.15 * Math.sin(t * 7 + i)); });
  M.miners.forEach(({ r, x0, z0 }, i) => {
    const run = beat === "conflict" ? clamp((f - T.s2 - 6) / 60) : 0;
    r.root.position.set(x0 + (i - 1) * 2 * run, MINE_Y, z0 + 9 * run); r.root.rotation.y = run > 0 ? 0 : (i - 1) * -0.4;
    r.pose(run > 0 ? mix(walk(fc * 0.35 + i, 1.4), { armL: [0.6, 0.5, 2.0] as V3, expr: "panic", blink: 0 }) : mix(GESTURES.point, { armR: [1.8, 0.3, 0.1] as V3, headNod: -0.4, expr: f >= T.salt + 6 ? "shock" : "smile", blink: blinkAt(fc, 5 + i) }));
  });
  // payoff miners cheer
  S.miners.forEach((r, i) => r.pose(mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6 + i)), expr: "laugh", blink: blinkAt(fc, 9 + i) })));

  // Kai
  let kp: V3 = [1.3, 0, 24.6], ky = 0.1, kpose = {}, kexpr: string = "shock", ks = 1.1;
  if (beat === "hook") { kpose = { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3, headTilt: 0.1 * Math.sin(t * 10) }; kexpr = "shock"; }
  else if (beat === "context" && !under) { kp = [-2.2, 0, 25.5]; ky = 0.5; kpose = f < T.stuck ? mix(GESTURES.point, { armR: [1.3, 0.2, 0.1] as V3, headYaw: 0.5 }) : mix(GESTURES.think); kexpr = f < T.stuck ? "grin" : "nervous"; }
  else if (under) { kp = [0.6, MINE_Y, 5.4]; ky = 0.25; ks = 1.0; kpose = beat === "conflict" ? mix(walk(fc * 0.35, 1.4), { armL: [0.6, 0.5, 2.0] as V3, armR: [0.6, 0.5, 2.0] as V3 }) : mix(GESTURES.point, { armR: [1.9, 0.3, 0.1] as V3, headNod: -0.4 }); kexpr = beat === "conflict" ? "panic" : "shock";
    if (beat === "conflict") kp = [0.6, MINE_Y, 5.4 + 6 * clamp((f - T.s2 - 6) / 60)]; }
  else if (beat === "conflict") { kp = [4.2, 0, 23.5]; ky = 0.2; ks = 1.2; kpose = { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3, headTilt: 0.1 * Math.sin(t * 12) }; kexpr = "panic"; }
  else if (beat === "turn") { kp = [-25.6, 0, 1.9]; ky = -0.9; ks = 1.1; kpose = mix(GESTURES.point, { armR: [1.3, 0.3, 0.1] as V3, headYaw: 0.3 }); kexpr = f >= T.canal ? "shock" : "dazed"; }
  else { kp = [X1, 0, 0.6]; ky = 0; ks = 0.95; kpose = f < T.every ? mix(GESTURES.shrug) : mix(GESTURES.cheer, { bob: 0.07 * Math.abs(Math.sin(t * 6)) }); kexpr = f < T.every ? "nervous" : "victory"; }
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 6 }));

  const c = camCut(K, f);
  const k = kick(f, T.stuck, 0.05) + kick(f, T.whirl, 0.05) + kick(f, T.eleven, 0.06) + kick(f, T.every, 0.04);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.05 : beat === "conflict" ? -0.05 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.6], under ? 12 : beat === "payoff" ? 6 : 30);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const LakeVanish: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.1, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && <Card x={540} y={250} text={"1 DRILL BIT vs\nA WHOLE LAKE"} size={104} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {beat === "context" && f < T.stuck && <Card x={540} y={250} text={"LOUISIANA, 1980"} size={104} bg={C.paper} rot={3} t={(f - T.s1 - 4) / 7} />}
      {beat === "context" && f >= T.stuck && f < T.salt && <Card x={540} y={250} text={"DRILL: STUCK?!"} size={110} bg={C.red} color={C.paper} rot={-3} t={(f - T.stuck) / 7} />}
      {beat === "context" && f >= T.salt && <Card x={540} y={250} text={"A SALT MINE\nUNDERNEATH!"} size={104} bg={C.yellow} rot={3} t={(f - T.salt - 4) / 7} />}
      {beat === "conflict" && f < T.whirl && <Card x={540} y={250} text={"WATER IN →\nSALT DISSOLVES"} size={96} bg={C.paper} rot={-3} t={(f - T.s2 - 4) / 7} />}
      {beat === "conflict" && f >= T.whirl && f < T.eleven && <Card x={540} y={250} text={"WHIRLPOOL!"} size={124} bg={C.blue} color={C.paper} rot={3} t={(f - T.whirl) / 7} />}
      {beat === "conflict" && f >= T.eleven && <Card x={540} y={250} text={"RIG + 11 BARGES\n+ A TUGBOAT"} size={98} bg={C.red} color={C.paper} rot={-3} t={(f - T.eleven + 6) / 7} />}
      {beat === "turn" && f < T.canal && <Card x={540} y={250} text={"3 HOURS:\nLAKE GONE"} size={116} bg={C.paper} rot={-3} t={(f - T.s3 - 4) / 7} />}
      {beat === "turn" && f >= T.canal && <Card x={540} y={250} text={"CANAL FLOWS\nBACKWARDS ⟲"} size={104} bg={C.yellow} rot={3} t={(f - T.canal) / 7} />}
      {beat === "payoff" && f < T.every && <Card x={540} y={250} text={"THE MINERS…?"} size={116} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.every && <Card x={540} y={250} text={"ALL GOT OUT\nALIVE ✓"} size={120} bg={C.red} color={C.paper} rot={3} t={(f - T.every) / 7} />}
      <SfxPop f={f} text="SPLOOOSH!" at={T.s2 + 8} len={22} x={700} y={640} w={620} rot={6} />
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s2 - 8 && f < T.s2 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <SfxSmash f={f} text="1980" at={T.s1} />
      <InkySplash f={f} at={T.s2} />
      <SfxSmash f={f} text="GLUG!" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

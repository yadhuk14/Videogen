// "The man who won the lottery 14 times" (clever-loophole format, true story, ~22 s). Theme C.
// Sets: a mountain of tickets (hook), a chalkboard + a floor that fills with every combination (context), a workshop
// that escalates from hand-filled tickets to investors, printers and a warehouse (conflict), Virginia 1992: jackpot
// board, ball machine, ticket trucks, win (turn), and a yellow stage where a padlock closes the loophole (payoff).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig, ToyOutfit } from "../../toys/rig";
import { blinkAt, mix, GESTURES, idle } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card, easeOutBack } from "../../theme/kit";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, glass, noInk, camCut, textPlane } from "../../theme/build";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const LOTTOLOOP_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const pop = (f: number, at: number, len = 9) => (f < at ? 0 : easeOutBack((f - at) / len));
const XV = 300, X1 = 600;
const N = 1400;

const K: Key[] = [
  { f: 0, pos: [1.6, 2.9, 9.5], look: [0, 2.0, 0], fov: 42 },
  { f: T.s1 - 1, pos: [0.8, 2.8, 7.6], look: [0, 2.2, 0], fov: 42 },
  { f: T.s1, pos: [0.6, 2.0, 7.4], look: [0, 1.6, -2], fov: 42 },
  { f: T.combos, pos: [1.0, 2.6, 7.8], look: [0, 1.3, -1.5], fov: 42 },
  { f: T.every, pos: [1.5, 6.5, 10.5], look: [0, 0.3, 0.5], fov: 44 },
  { f: T.s2 - 1, pos: [1.2, 7.5, 12], look: [0, 0.3, 1], fov: 44 },
  { f: T.s2, pos: [0.8, 2.2, 6.4], look: [0, 1.0, 0], fov: 42 },
  { f: T.investors - 2, pos: [1.6, 2.1, 6.2], look: [1.0, 1.1, 0], fov: 42 },
  { f: T.printers + 4, pos: [-0.8, 2.2, 6.4], look: [-1.2, 1.1, 0], fov: 42 },
  { f: T.warehouse + 4, pos: [0.5, 6, 15], look: [0, 1.6, -3], fov: 46 },
  { f: T.s3 - 1, pos: [0.0, 7.5, 18], look: [0, 1.8, -4], fov: 46 },
  { f: T.s3, pos: [XV + 0.6, 2.4, 9], look: [XV, 2.3, -2], fov: 42 },
  { f: T.jackpot, pos: [XV + 0.2, 3.1, 6.6], look: [XV, 3.1, -4], fov: 42 },
  { f: T.truck - 20, pos: [XV + 0.3, 2.9, 7.2], look: [XV, 2.6, -3], fov: 42 },
  { f: T.truck, pos: [XV + 0.6, 1.7, 11.5], look: [XV, 1.1, 3], fov: 44 },
  { f: T.won, pos: [XV + 0.4, 2.4, 8.6], look: [XV, 2.0, -1], fov: 44 },
  { f: T.s4 - 1, pos: [XV + 0.2, 2.4, 8.0], look: [XV, 2.0, -1], fov: 44 },
  { f: T.s4, pos: [X1 + 0.4, 1.7, 6.6], look: [X1, 1.3, 0], fov: 42 },
  { f: T.total, pos: [X1 - 0.1, 1.6, 5.8], look: [X1, 1.3, 0], fov: 42 },
];

const MANDEL: ToyOutfit = cast({ jacket: "#3a3a3a", pants: C.ink, boots: C.ink, hat: "hair", hair: "#5a3a22", skin: "#f5c9a0", moustache: "#5a3a22", build: "stout" });
const FRIENDS: ToyOutfit[] = [
  cast({ jacket: C.red, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067" }),
  cast({ jacket: C.yellow, pants: C.ink, boots: C.ink, hat: "hair", hair: "#8a5a2b", skin: "#ffe2c2" }),
  cast({ jacket: "#5b8fd6", pants: C.ink, boots: C.ink, hat: "hair", hair: "#5a3a22", skin: "#ecd0b6" }),
];
const INVESTORS: ToyOutfit[] = [0, 1].map((i) => cast({ jacket: C.ink, pants: C.ink, boots: C.ink, hat: "tophat", skin: i ? "#c99067" : "#f5c9a0", moustache: i ? undefined : "#e6e6e6", build: "stout" }));
const TICKET_COLS = ["#fffaf0", "#ffe27a", "#ffc2c8", "#cfe3ff"];

function buildTickets(root: THREE.Object3D) {
  const geo = new THREE.BoxGeometry(0.34, 0.015, 0.18);
  const m = new THREE.InstancedMesh(geo, lam({ color: "#ffffff" }), N); m.castShadow = true; m.receiveShadow = true;
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) m.setColorAt(i, col.set(TICKET_COLS[i % 4]));
  root.add(m);
  return m;
}

function buildMain(root: THREE.Object3D) {
  const set = grp(root);
  const floor = mesh(BOX, lam({ color: "#c9b48e" }), set); floor.scale.set(60, 0.2, 60); floor.position.y = -0.1;
  // chalkboard
  const board = grp(set, [0, 0, -3.2]);
  { const fr = mesh(BOX, lam({ color: "#7a4a2a" }), board); fr.scale.set(4.4, 2.9, 0.15); fr.position.y = 2.3;
    const tx = noInk(textPlane("COMBINATIONS\n< JACKPOT\n= BUY THEM ALL!", 4.0, 2.5, "#2d4a3a", "#ffffff", 150)); tx.position.set(0, 2.3, 0.09); board.add(tx);
    for (const s of [-1, 1]) { const l = mesh(BOX, lam({ color: "#7a4a2a" }), board); l.scale.set(0.12, 1.0, 0.12); l.position.set(s * 1.9, 0.5, 0); } }
  // workshop: table + piles, investors' money bags, printers, warehouse shelves
  const shop = grp(set);
  const table = grp(shop, [0, 0, 0]);
  { const top = mesh(BOX, lam({ color: "#9a5a2a" }), table); top.scale.set(3.0, 0.12, 1.4); top.position.y = 0.8; for (const [x, z] of [[1.3, 0.55], [-1.3, 0.55], [1.3, -0.55], [-1.3, -0.55]]) { const l = mesh(BOX, lam({ color: "#7a4a2a" }), table); l.scale.set(0.1, 0.8, 0.1); l.position.set(x, 0.4, z); } }
  const piles = Array.from({ length: 5 }, (_, i) => { const p = mesh(BOX, lam({ color: TICKET_COLS[i % 4] }), shop); p.position.set(-1.1 + i * 0.55, 0.86, 0.35); return p; });
  const bags = [0, 1, 2].map((i) => { const g = grp(shop, [2.0 + i * 0.5, 0, 0.9 - i * 0.3]); const b = mesh(BALL, lam({ color: "#c9a25a" }), g); b.scale.set(0.3, 0.35, 0.3); b.position.y = 0.33; const tie = mesh(CYL, lam({ color: C.ink }), g); tie.scale.set(0.08, 0.08, 0.08); tie.position.y = 0.68; const d = noInk(textPlane("$", 0.3, 0.3, "#c9a25a", C.ink, 700)); d.position.set(0, 0.35, 0.31); g.add(d); return g; });
  const printers = [0, 1].map((i) => { const g = grp(shop, [-2.4 - i * 1.2, 0, 0.2 - i * 0.6]); const b = mesh(BOX, lam({ color: "#e8e8e8" }), g); b.scale.set(1.0, 0.8, 0.8); b.position.y = 0.4; const sl = mesh(BOX, lam({ color: C.ink }), g); sl.scale.set(0.7, 0.06, 0.1); sl.position.set(0, 0.55, 0.41); const lt = mesh(BALL, new THREE.MeshBasicMaterial({ color: "#3ad16a", toneMapped: false }), g); lt.scale.setScalar(0.06); lt.position.set(0.35, 0.7, 0.41); return g; });
  const shelves = grp(shop);
  const bundles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.32, 0.4), lam({ color: "#fffaf0" }), 360); bundles.castShadow = true; shelves.add(bundles);
  { const tmp = new THREE.Object3D(); let k = 0; const col = new THREE.Color();
    for (let row = 0; row < 4; row++) for (let side = -1; side <= 1; side += 2) for (let b = 0; b < 9; b++) for (let lvl = 0; lvl < 5; lvl++) {
      if (k >= 360) break; tmp.position.set(side * (3.2 + row * 2.2), 0.2 + lvl * 0.42, -1.5 - b * 0.9); tmp.rotation.set(0, Math.PI / 2, 0); tmp.updateMatrix(); bundles.setMatrixAt(k, tmp.matrix); bundles.setColorAt(k, col.set(TICKET_COLS[(k * 7) % 4])); k++; }
    for (let row = 0; row < 4; row++) for (const side of [-1, 1]) { const rack = mesh(BOX, lam({ color: C.blue }), shelves); rack.scale.set(0.08, 2.3, 8.5); rack.position.set(side * (3.2 + row * 2.2) + side * 0.45, 1.15, -5.1); } }
  const friends = FRIENDS.map((o, i) => { const r = new ToyRig(o); r.root.position.set(-0.9 + i * 0.9, 0, -0.95); r.root.rotation.y = 0; r.root.scale.setScalar(0.8); shop.add(r.root); return r; });
  const investors = INVESTORS.map((o, i) => { const r = new ToyRig(o); r.root.position.set(1.9 + i * 0.8, 0, -0.4); r.root.rotation.y = -0.5; r.root.scale.setScalar(0.82); shop.add(r.root); return r; });
  const mandel = new ToyRig(MANDEL); mandel.root.scale.setScalar(0.85); set.add(mandel.root);
  return { set, board, shop, table, piles, bags, printers, shelves, friends, investors, mandel };
}

function buildVirginia(root: THREE.Object3D) {
  const set = grp(root, [XV, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#6fbf5a" }), set); floor.scale.set(60, 0.2, 60); floor.position.y = -0.1;
  const road = mesh(BOX, lam({ color: "#4a4f5e" }), set); road.scale.set(60, 0.02, 2.6); road.position.set(0, 0.01, 3.2);
  const jb = grp(set, [0, 0, -4]);
  { const tx = noInk(textPlane("JACKPOT\n$27,000,000", 5.0, 2.6, C.red, C.paper, 170)); tx.position.y = 3.4; jb.add(tx); const back = mesh(BOX, lam({ color: C.ink }), jb); back.scale.set(5.3, 2.9, 0.1); back.position.set(0, 3.4, -0.08);
    for (const s of [-1, 1]) { const p = mesh(BOX, lam({ color: C.ink }), jb); p.scale.set(0.15, 2.0, 0.15); p.position.set(s * 2.0, 1.0, -0.1); } }
  const mach = grp(set, [-1.3, 0, -0.2]);
  const bowl = noInk(new THREE.Mesh(BALL, glass(0.22))); bowl.scale.setScalar(0.9); bowl.position.y = 1.6; mach.add(bowl);
  const stand = mesh(CYL, lam({ color: C.red }), mach); stand.scale.set(0.35, 0.7, 0.35); stand.position.y = 0.35;
  const balls = Array.from({ length: 14 }, (_, i) => { const b = mesh(BALL, lam({ color: [C.red, C.yellow, "#5b8fd6", C.paper][i % 4] }), mach); b.scale.setScalar(0.16); return b; });
  const trucks = [0, 1, 2].map((i) => {
    const g = grp(set, [0, 0, 3.2]);
    const box = mesh(BOX, lam({ color: C.paper }), g); box.scale.set(2.6, 1.4, 1.3); box.position.set(-0.4, 1.05, 0);
    const lbl = noInk(textPlane("TICKETS", 2.2, 0.6, C.yellow, C.ink, 200)); lbl.position.set(-0.4, 1.1, 0.66); g.add(lbl);
    const cab = mesh(BOX, lam({ color: [C.red, C.blue, C.red][i] }), g); cab.scale.set(0.9, 1.0, 1.2); cab.position.set(1.4, 0.85, 0);
    for (const [x, z] of [[1.3, 0.62], [-1.2, 0.62], [1.3, -0.62], [-1.2, -0.62]]) { const w = mesh(CYL, lam({ color: C.ink }), g); w.rotation.x = Math.PI / 2; w.scale.set(0.3, 0.2, 0.3); w.position.set(x, 0.3, z); }
    return g;
  });
  const confetti = Array.from({ length: 60 }, (_, i) => { const p = noInk(new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ color: [C.red, C.yellow, "#5b8fd6", C.paper][i % 4], toneMapped: false, side: THREE.DoubleSide }))); set.add(p); return p; });
  return { set, mach, balls, trucks, confetti };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [X1, 0, 0]);
  const burst = buildSunburst([X1, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const stack = grp(st, [-0.9, 0, -0.3]);
  for (let i = 0; i < 7; i++) { const b = mesh(BOX, lam({ color: TICKET_COLS[i % 4] }), stack); b.scale.set(1.3, 0.22, 0.7); b.position.set((rnd(i, 1) - 0.5) * 0.12, 0.11 + i * 0.23, 0); b.rotation.y = (rnd(i, 2) - 0.5) * 0.2; }
  const lock = grp(st, [-0.9, 2.3, 0.1]);
  const body = mesh(BOX, phong({ color: C.yellow, shininess: 90 }), lock); body.scale.set(1.1, 0.9, 0.4);
  const key = mesh(CYL, lam({ color: C.ink }), lock); key.rotation.x = Math.PI / 2; key.scale.set(0.09, 0.05, 0.09); key.position.set(0, 0.05, 0.21);
  const shackle = grp(lock); const sh = mesh(new THREE.TorusGeometry(0.36, 0.09, 12, 32, Math.PI), phong({ color: "#b8b8b8", shininess: 120 }), shackle); sh.position.y = 0.45;
  for (const s of [-1, 1]) { const leg = mesh(CYL, phong({ color: "#b8b8b8", shininess: 120 }), shackle); leg.scale.set(0.09, 0.4, 0.09); leg.position.set(s * 0.36, 0.25, 0); }
  const mandel = new ToyRig(MANDEL); mandel.root.position.set(1.7, 0, -0.6); mandel.root.rotation.y = -0.4; mandel.root.scale.setScalar(0.85); st.add(mandel.root);
  return { st, burst, lock, shackle };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const main = buildMain(root), va = buildVirginia(root), stage = buildStage(root), tickets = buildTickets(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, main, va, stage, tickets, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), M = W.main, V = W.va, S = W.stage;
  M.set.visible = beat === "hook" || beat === "context" || beat === "conflict";
  V.set.visible = beat === "turn"; S.st.visible = S.burst.root.visible = beat === "payoff";
  M.board.visible = beat === "context"; M.shop.visible = beat === "conflict";

  // ---- tickets (instanced): hook = a mountain; context = a floor of every combination; else hidden ----
  const tmp = new THREE.Object3D();
  const reveal = beat === "context" ? sm(f, T.combos - 6, 40) * 0.5 + sm(f, T.every - 4, 30) * 0.5 : 0;
  W.tickets.visible = beat === "hook" || (beat === "context" && reveal > 0.01);
  for (let i = 0; i < N; i++) {
    if (beat === "hook") {
      const a = rnd(i, 1) * Math.PI * 2, r = Math.sqrt(rnd(i, 2)) * 3.2, h = Math.max(0, 2.3 * (1 - r / 3.2)) * (0.75 + 0.25 * rnd(i, 3));
      tmp.position.set(Math.cos(a) * r, h + 0.01, Math.sin(a) * r); tmp.rotation.set((rnd(i, 4) - 0.5) * 1.2, rnd(i, 5) * 6.3, (rnd(i, 6) - 0.5) * 1.2); tmp.scale.setScalar(1);
      if (i < 120) { const u = ((f * 0.012 + rnd(i, 7)) % 1); tmp.position.set((rnd(i, 8) - 0.5) * 7, 7 - 7 * u, (rnd(i, 9) - 0.5) * 4); tmp.rotation.set(f * 0.1 + i, f * 0.07, i); }
    } else {
      const cols = 40, gx = i % cols, gz = Math.floor(i / cols);
      const x = (gx - cols / 2) * 0.4, z = -1.6 + gz * 0.26;
      const d = Math.hypot(x, z) / 9;
      const on = clamp((reveal - d * 0.9) * 6);
      tmp.position.set(x, 0.01 + 0.6 * (1 - on) * on, z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(Math.max(0.0001, on));
    }
    tmp.updateMatrix(); W.tickets.setMatrixAt(i, tmp.matrix);
  }
  W.tickets.instanceMatrix.needsUpdate = true; W.tickets.computeBoundingSphere();

  // ---- workshop escalation ----
  M.piles.forEach((p, i) => { const h = 0.05 + 0.5 * sm(f, T.s2 + i * 6, 40); p.scale.set(0.45, h, 0.3); p.position.y = 0.86 + h / 2; });
  M.friends.forEach((r, i) => r.pose(mix(GESTURES.sit, { armR: [1.2 + 0.15 * Math.sin(t * 14 + i), 0.1, 0.9] as V3, armL: [1.0, 0.1, 1.0] as V3, headNod: 0.3, expr: "focused", blink: blinkAt(fc, 3 + i) })));
  M.friends.forEach((r) => (r.root.position.y = 0.25));
  M.investors.forEach((r, i) => { const s = pop(f, T.investors - 2 + i * 3); r.root.scale.setScalar(0.82 * s); r.root.visible = s > 0.01; r.pose(mix(GESTURES.wave, { expr: "grin", blink: blinkAt(fc, 6 + i) })); });
  M.bags.forEach((b, i) => { const s = pop(f, T.investors + i * 3); b.scale.setScalar(s); b.visible = s > 0.01; });
  M.printers.forEach((p, i) => { const s = pop(f, T.printers - 2 + i * 3); p.scale.setScalar(s); p.visible = s > 0.01; p.position.y = 0.02 * Math.abs(Math.sin(t * 20 + i)); });
  const wh = sm(f, T.warehouse - 4, 20);
  M.shelves.visible = wh > 0.01; M.shelves.scale.set(1, wh, 1);

  // ---- Mandel ----
  if (beat === "context") { M.mandel.root.position.set(-1.6, 0, -1.6); M.mandel.root.rotation.y = 0.4; M.mandel.root.visible = true;
    M.mandel.pose(mix(f < T.combos ? GESTURES.point : f < T.every ? GESTURES.think : GESTURES.cheer, f < T.combos ? { armR: [1.2, 1.0, 0.1] as V3, headYaw: -0.6 } : {}, { expr: f < T.every ? "focused" : "victory", blink: blinkAt(fc, 2) })); }
  else if (beat === "conflict") { M.mandel.root.position.set(-2.0, 0, -1.6); M.mandel.root.rotation.y = 0; M.mandel.root.visible = true; M.mandel.pose(mix(GESTURES.point, { armR: [1.3, 0.7, 0.1] as V3, expr: "grin", blink: blinkAt(fc, 2) })); }
  else M.mandel.root.visible = false;

  // ---- Virginia ----
  V.balls.forEach((b, i) => { const won = f >= T.won; const a = t * (won ? 9 : 4) + i * 1.7; b.position.set(0.55 * Math.sin(a * 1.3 + i), 1.6 + 0.55 * Math.sin(a + i * 2.1), 0.55 * Math.cos(a * 0.9 + i)); });
  V.trucks.forEach((g, i) => { const x = (f - (T.truck - 5) - i * 14) * 0.25; g.visible = x > -12 && x < 12; g.position.x = x; g.position.y = 0.03 * Math.abs(Math.sin(f * 0.8 + i)); });
  V.confetti.forEach((p, i) => { const u = (f - T.won) / 40; p.visible = beat === "turn" && u > 0; p.position.set((rnd(i, 1) - 0.5) * 7, 5.5 - (u * (2 + 3 * rnd(i, 2))) % 6, -1 + (rnd(i, 3) - 0.5) * 3); p.rotation.set(f * 0.2 + i, f * 0.13, i); });

  // ---- payoff: padlock clamps shut ----
  const close = sm(f, T.loophole - 6, 8);
  S.shackle.position.y = 0.3 * (1 - close); S.lock.position.y = 2.3 + 0.05 * Math.sin(t * 3); S.lock.rotation.z = 0.05 * Math.sin(t * 2);

  // ---- Kai ----
  let kp: V3 = [0.2, 2.05, 0.6], ky = 0.1, kpose = {}, kexpr: string = "victory", ks = 0.75;
  if (beat === "hook") { kpose = mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6)) }); kexpr = f < 50 ? "victory" : "focused"; }
  else if (beat === "context") { kp = [1.5, 0, -1.4]; ky = -0.4; ks = 0.85; kpose = f < T.every ? mix(idle(t, 1), GESTURES.think) : mix(GESTURES.shrug); kexpr = f < T.every ? "focused" : "shock"; }
  else if (beat === "conflict") { kp = [1.0, 0, 1.6]; ky = 0.1; ks = 0.8; kpose = f < T.warehouse ? mix(GESTURES.point, { armR: [1.2, 0.6, 0.1] as V3, headYaw: -0.4 }) : { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3 }; kexpr = f < T.warehouse ? "grin" : "shock";
    if (f >= T.warehouse) kp = [0.6, 0, 3.2]; }
  else if (beat === "turn") { kp = [XV + 1.0, 0, 1.4]; ky = -0.35; ks = 0.9; kpose = f < T.won ? mix(GESTURES.point, { armR: [1.5, 0.4, 0.1] as V3, headYaw: -0.4 }) : mix(GESTURES.cheer, { bob: 0.08 * Math.abs(Math.sin(t * 7)) }); kexpr = f < T.won ? "grin" : "victory"; }
  else { kp = [X1 + 0.6, 0, 0.6]; ky = -0.25; ks = 0.95; kpose = f < T.loophole ? mix(GESTURES.shrug) : mix(GESTURES.point, { armR: [1.2, 0.9, 0.1] as V3, headYaw: -0.4 }); kexpr = f < T.loophole ? "nervous" : "laugh"; }
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 5 }));

  const c = camCut(K, f);
  const k = kick(f, T.combos, 0.04) + kick(f, T.warehouse, 0.05) + kick(f, T.won, 0.07) + kick(f, T.loophole, 0.06);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.05 : beat === "conflict" ? -0.04 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.6], beat === "conflict" && f >= T.warehouse ? 14 : 7);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const LottoLoop: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  const step = beat === "conflict" ? (f >= T.warehouse ? "+ A WAREHOUSE" : f >= T.printers ? "+ PRINTERS" : f >= T.investors ? "+ INVESTORS" : "BY HAND ✍") : null;
  const stepAt = f >= T.warehouse ? T.warehouse : f >= T.printers ? T.printers : f >= T.investors ? T.investors : T.s2 + 6;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.1, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && f < 50 && <Card x={540} y={250} text={"WON THE LOTTERY\n14 TIMES"} size={104} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= 50 && <Card x={540} y={250} text={"NOT LUCK. MATHS."} size={104} bg={C.paper} rot={3} t={(f - 50) / 7} />}
      {beat === "context" && f < T.combos && <Card x={540} y={250} text={"STEFAN MANDEL\n🧮"} size={104} bg={C.paper} rot={-3} t={(f - T.s1 - 4) / 7} />}
      {beat === "context" && f >= T.combos && f < T.every && <Card x={540} y={250} text={"COMBINATIONS\n< JACKPOT"} size={104} bg={C.yellow} rot={3} t={(f - T.combos) / 7} />}
      {beat === "context" && f >= T.every && <Card x={540} y={250} text={"BUY EVERY\nSINGLE ONE!"} size={110} bg={C.red} color={C.paper} rot={-3} t={(f - T.every) / 7} />}
      {step && <Card x={540} y={250} text={step} size={112} bg={f >= T.warehouse ? C.red : C.yellow} color={f >= T.warehouse ? C.paper : C.ink} rot={f >= T.printers ? 3 : -3} t={(f - stepAt) / 6} />}
      {beat === "turn" && f < T.jackpot && <Card x={540} y={250} text={"VIRGINIA, 1992"} size={110} bg={C.paper} rot={-3} t={(f - T.s3 - 4) / 7} />}
      {beat === "turn" && f >= T.jackpot && f < T.truck && <Card x={540} y={250} text={"~7 MILLION\nCOMBINATIONS"} size={100} bg={C.yellow} rot={3} t={(f - T.jackpot - 20) / 7} />}
      {beat === "turn" && f >= T.truck && f < T.won && <Card x={540} y={250} text={"BY THE\nTRUCKLOAD 🚚"} size={110} bg={C.paper} rot={-3} t={(f - T.truck) / 7} />}
      {beat === "turn" && f >= T.won && <Card x={540} y={250} text={"WON! 💰"} size={140} bg={C.yellow} rot={3} t={(f - T.won) / 6} />}
      <SfxPop f={f} text="JACKPOT!" at={T.won} len={16} x={700} y={640} w={640} rot={6} />
      {beat === "payoff" && f < T.loophole && <Card x={540} y={250} text={"THEN… RULES\nCHANGED"} size={110} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.loophole && <Card x={540} y={250} text={"LOOPHOLE:\nCLOSED 🔒"} size={120} bg={C.red} color={C.paper} rot={3} t={(f - T.loophole) / 7} />}
      <SfxPop f={f} text="CLACK!" at={T.loophole + 2} len={18} x={330} y={700} w={480} rot={-8} />
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s2 - 8 && f < T.s2 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <SfxSmash f={f} text="MATHS!" at={T.s1} />
      <InkySplash f={f} at={T.s2} />
      <SfxSmash f={f} text="1992" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

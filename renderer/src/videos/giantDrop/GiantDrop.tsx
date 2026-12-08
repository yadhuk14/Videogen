// "What if a rainstorm dropped all its water in one giant drop?" (user's script, after Randall Munroe's What If #12,
// tightened to ~22 s). Theme C, copied from paperJet. One farm set (house + porch + two old-timers in rocking chairs,
// trees, storm cloud), a blue "science" set (air column -> rain -> squeezed into one ball) and a yellow sunburst stage.
// Colour script: HOOK red (giant drop hangs over the house, Kai gapes) -Inky splash-> paper (porch, storm rolls in)
// -SFX "SCIENCE!"-> blue (column fills with 6 cm of rain = 600 million tons; squeeze into a 1 km ball) -SFX "IT FALLS!"->
// night (drop falls, hits, supersonic ring of water flattens the farm; Kai saved by his hill) -Inky splash-> yellow
// sunburst ("Skrillex Storm": a little drop with a face lands on the beat).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { twoTone } from "../bridge/shade";
import { ToyRig, ToyOutfit } from "../../toys/rig";
import { blinkAt, mix, GESTURES, idle } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky, SpeedLines } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card, easeOutBack } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const GIANTDROP_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "turn" : f < T.s4 ? "conflict" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const pop = (f: number, at: number, len = 9) => (f < at ? 0 : easeOutBack((f - at) / len));

// world layout
const IMP: V3 = [0, 0, -50];       // impact point (behind the house)
const DR = 16;                     // giant drop radius (toy scale)
const LAB_X = 300, STAGE_X = 600;  // science set + payoff stage sit far away from the farm
const KAI_HILL: V3 = [3.2, 0, 8.5];

// ---------------- camera ----------------
const K: Key[] = [
  // hook: low, looking up past Kai and the house at the drop hanging in the storm
  { f: 0, pos: [2.4, 0.3, 9.0], look: [0.6, 11, -30], fov: 48 },
  { f: T.s1 - 1, pos: [2.9, 0.3, 10.6], look: [0.4, 13, -32], fov: 48 },
  // context: the porch
  { f: T.s1, pos: [-2.4, 2.1, 10.5], look: [0.5, 1.3, -1], fov: 40 },
  { f: T.storm, pos: [-0.6, 2.4, 11.5], look: [-0.5, 2.2, -2], fov: 42 },
  { f: T.s2 - 1, pos: [1.5, 3.2, 13], look: [-3, 4.5, -8], fov: 44 },
  // turn: the science column
  { f: T.s2, pos: [LAB_X + 3, 4.0, 14], look: [LAB_X, 4.6, 0], fov: 42 },
  { f: T.tons, pos: [LAB_X + 1.5, 2.6, 11.5], look: [LAB_X, 2.2, 0], fov: 42 },
  { f: T.squeeze, pos: [LAB_X + 0.5, 3.2, 12.5], look: [LAB_X, 3.6, 0], fov: 42 },
  { f: T.s3 - 1, pos: [LAB_X - 1, 4.5, 24], look: [LAB_X, 6.5, 0], fov: 44 },
  // conflict: the fall, the hit, the blast
  { f: T.s3, pos: [6, 2.2, 19], look: [0, 26, -50], fov: 48 },
  { f: T.hits - 2, pos: [4, 2.6, 21], look: [0, 18, -50], fov: 48 },
  { f: T.blasts + 10, pos: [3, 3.2, 21], look: [0, 7, -30], fov: 48 },
  { f: T.flat, pos: [9, 16, 26], look: [1, 0, -14], fov: 50 },
  { f: T.s4 - 1, pos: [12, 28, 34], look: [0, 0, -22], fov: 52 },
  // payoff: stage
  { f: T.s4, pos: [STAGE_X + 1.2, 2.0, 8.5], look: [STAGE_X, 1.4, 0], fov: 42 },
  { f: T.drop - 8, pos: [STAGE_X + 0.4, 1.9, 7.5], look: [STAGE_X, 1.5, 0], fov: 42 },
  { f: T.total, pos: [STAGE_X - 0.3, 1.8, 7.0], look: [STAGE_X, 1.4, 0], fov: 42 },
];
function camAt(f: number) {
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  if (K[i + 1].f - K[i].f <= 1 && f >= K[i + 1].f) return camKeys(K.slice(i + 1), f);
  return camKeys(K.slice(i), f);
}

// ---------------- helpers ----------------
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 40, 28);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const grp = (p: THREE.Object3D, at: V3 = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const WATER = "#2f86d6";

const OLD: ToyOutfit[] = [
  cast({ jacket: C.red, pants: "#5a4a3a", boots: C.ink, hat: "hair", hair: "#e6e6e6", skin: "#f5c9a0", moustache: "#e6e6e6", build: "stout" }),
  cast({ jacket: "#5b8fd6", pants: C.ink, boots: C.ink, hat: "hair", hair: "#f2f2f2", skin: "#c99067" }),
];
const SCI: ToyOutfit[] = [
  cast({ jacket: "#ffffff", pants: C.ink, boots: C.ink, hat: "hair", hair: "#5a3a22", skin: "#f5c9a0", goggles: "#9fd0ff" }),
  cast({ jacket: "#ffffff", pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067", build: "stout", moustache: "#2a201a" }),
];

function rocker(parent: THREE.Object3D, at: V3) {
  const wood = lam({ color: "#9a5a2a" });
  const g = grp(parent, at);
  const seat = mesh(BOX, wood, g); seat.scale.set(0.7, 0.08, 0.6); seat.position.y = 0.42;
  const back = mesh(BOX, wood, g); back.scale.set(0.7, 0.8, 0.08); back.position.set(0, 0.82, -0.3); back.rotation.x = -0.15;
  for (const s of [-1, 1]) {
    const r = mesh(new THREE.TorusGeometry(0.9, 0.035, 6, 24, 1.3), wood, g); r.rotation.y = Math.PI / 2; r.rotation.z = -Math.PI / 2 - 0.65; r.position.set(s * 0.3, 0.9, 0);
    for (const z of [-0.22, 0.22]) { const l = mesh(BOX, wood, g); l.scale.set(0.05, 0.4, 0.05); l.position.set(s * 0.3, 0.22, z); }
  }
  return g;
}

function buildFarm(root: THREE.Object3D) {
  const farm = grp(root);
  const ground = mesh(BOX, lam({ color: "#6fbf5a" }), farm); ground.scale.set(600, 0.2, 600); ground.position.y = -0.1;
  const mud = mesh(new THREE.CircleGeometry(1, 64), lam({ color: "#6b4a2b" }), farm); mud.rotation.x = -Math.PI / 2; mud.position.set(IMP[0], 0.02, IMP[2]);
  const hill = mesh(BALL, lam({ color: "#5aa64a" }), farm); hill.scale.set(3.4, 0.7, 2.6); hill.position.set(KAI_HILL[0], -0.1, KAI_HILL[2]);
  // house + porch (parts kept separately so the flood can throw them)
  const house = grp(farm, [0, 0, -3]);
  const parts: THREE.Object3D[] = [];
  const body = grp(house); parts.push(body);
  { const b = mesh(BOX, lam({ color: "#f3dfb4" }), body); b.scale.set(4.4, 2.8, 3.4); b.position.y = 1.4;
    const door = mesh(BOX, lam({ color: C.blue }), body); door.scale.set(0.8, 1.6, 0.06); door.position.set(0, 0.8, 1.71);
    for (const s of [-1, 1]) { const w = mesh(BOX, lam({ color: C.yellow }), body); w.scale.set(0.8, 0.7, 0.06); w.position.set(s * 1.45, 1.7, 1.71); } }
  const roof = grp(house, [0, 2.8, 0]); parts.push(roof);
  { const r = mesh(new THREE.ConeGeometry(3.6, 1.8, 4, 1), lam({ color: C.red }), roof); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.75); r.position.y = 0.9;
    const ch = mesh(BOX, lam({ color: "#8a3a2a" }), roof); ch.scale.set(0.5, 1.2, 0.5); ch.position.set(1.1, 1.0, -0.4); }
  const porch = grp(house, [0, 0, 2.6]); parts.push(porch);
  { const d = mesh(BOX, lam({ color: "#c98a4a" }), porch); d.scale.set(5, 0.3, 1.9); d.position.y = 0.15;
    for (const s of [-1, 1]) { const p = mesh(BOX, lam({ color: C.paper }), porch); p.scale.set(0.14, 2.2, 0.14); p.position.set(s * 2.3, 1.25, 0.8); }
    const pr = mesh(BOX, lam({ color: C.red }), porch); pr.scale.set(5.2, 0.12, 2.1); pr.position.set(0, 2.4, 0.05); pr.rotation.x = 0.12; }
  // old-timers in rocking chairs (on the porch, in front of the house)
  const olds = OLD.map((o, i) => { const ch = rocker(farm, [i ? 1.15 : -1.15, 0.3, -0.1]); ch.rotation.y = i ? -0.25 : 0.25; const r = new ToyRig(o); r.root.scale.setScalar(0.72); r.root.position.set(0, 0.42, 0.05); ch.add(r.root); return { ch, rig: r }; });
  const trees = Array.from({ length: 14 }, (_, i) => {
    const a = rnd(i, 1) * Math.PI * 2, d = 10 + rnd(i, 2) * 40;
    let x = Math.cos(a) * d, z = -10 - Math.abs(Math.sin(a)) * d * 0.9;
    if (Math.abs(x) < 5 && z > -12) x += 8;
    const t = grp(farm, [x, 0, z]);
    const tr = mesh(CYL, lam({ color: "#7a4a2a" }), t); tr.scale.set(0.25, 1.4, 0.25); tr.position.y = 0.7;
    const cr = mesh(new THREE.ConeGeometry(1.2, 2.8, 10), lam({ color: "#3f8f4a" }), t); cr.position.y = 2.6; t.scale.setScalar(1.2 + rnd(i, 3));
    return t;
  });
  // storm cloud: big dark puffs around the drop
  const storm = grp(farm, [IMP[0], 0, IMP[2]]);
  const puffs = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2, rr = 8 + rnd(i, 4) * 34;
    const p = mesh(BALL, lam({ color: i % 3 ? "#5a6070" : "#4a5060" }), storm);
    p.position.set(Math.cos(a) * rr, 47 + rnd(i, 5) * 10, Math.sin(a) * rr * 0.6 - 4); p.scale.setScalar(9 + rnd(i, 6) * 7);
    return p;
  });
  const drop = mesh(BALL, phong({ color: WATER, shininess: 90, specular: new THREE.Color("#ffffff") }), farm);
  const shine = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); shine.layers.set(NOINK); drop.add(shine); shine.scale.set(0.18, 0.28, 0.05); shine.position.set(-0.45, 0.5, 0.75); shine.rotation.z = 0.5;
  // foam at the leading edge + the flood ring
  const foam = grp(drop);
  for (let i = 0; i < 16; i++) { const b = mesh(BALL, lam({ color: "#ffffff" }), foam); const a = (i / 16) * Math.PI * 2; b.position.set(Math.cos(a) * 0.55, -0.82, Math.sin(a) * 0.55); b.scale.setScalar(0.18 + 0.08 * rnd(i, 8)); }
  const flood = grp(farm, [IMP[0], 0, IMP[2]]);
  const sheet = mesh(CYL, phong({ color: WATER, shininess: 80 }), flood);
  const wall = mesh(new THREE.TorusGeometry(1, 0.06, 10, 72), lam({ color: "#e8f4ff" }), flood); wall.rotation.x = Math.PI / 2;
  const spray = Array.from({ length: 40 }, (_, i) => { const b = mesh(BALL, lam({ color: i % 3 ? "#ffffff" : "#9fd0ff" }), flood); return b; });
  return { farm, ground, mud, hill, house, parts, olds, trees, storm, puffs, drop, foam, flood, sheet, wall, spray };
}

function buildLab(root: THREE.Object3D) {
  const lab = grp(root, [LAB_X, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#6fbf5a" }), lab); floor.scale.set(80, 0.2, 80); floor.position.y = -0.1;
  const base = mesh(CYL, lam({ color: C.paper }), lab); base.scale.set(2.6, 0.2, 2.6); base.position.y = 0.1;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 11, 48, 1, true), new THREE.MeshPhongMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.22, shininess: 120, specular: new THREE.Color("#ffffff"), side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 5.7; glass.layers.set(NOINK); lab.add(glass);
  const rims = [0.2, 11.2].map((y) => { const r = mesh(new THREE.TorusGeometry(2.45, 0.08, 8, 64), lam({ color: C.ink }), lab); r.rotation.x = Math.PI / 2; r.position.y = y; return r; });
  const clouds = grp(lab);
  for (let i = 0; i < 9; i++) { const c = mesh(BALL, lam({ color: "#ffffff" }), clouds); const a = i * 2.4; c.position.set(Math.cos(a) * 1.2, 8.6 + rnd(i, 1) * 2, Math.sin(a) * 1.2); c.scale.setScalar(0.9 + rnd(i, 2) * 0.5); }
  const rain = Array.from({ length: 30 }, (_, i) => { const d = mesh(new THREE.CapsuleGeometry(0.06, 0.35, 4, 8), lam({ color: WATER }), lab); d.position.set((rnd(i, 3) - 0.5) * 3.4, 0, (rnd(i, 4) - 0.5) * 3.4); return d; });
  const water = mesh(new THREE.CylinderGeometry(2.38, 2.38, 1, 48), phong({ color: WATER, shininess: 90 }), lab);
  const ball = mesh(BALL, phong({ color: WATER, shininess: 90, specular: new THREE.Color("#ffffff") }), lab);
  const shine = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); shine.layers.set(NOINK); ball.add(shine); shine.scale.set(0.18, 0.28, 0.05); shine.position.set(-0.45, 0.5, 0.78); shine.rotation.z = 0.5;
  // ruler: red bracket beside the water
  const ruler = grp(lab, [2.9, 0, 0.6]);
  const bar = mesh(BOX, lam({ color: C.red }), ruler); bar.scale.set(0.12, 1, 0.12);
  const tips = [0, 1].map(() => { const t = mesh(BOX, lam({ color: C.red }), ruler); t.scale.set(0.5, 0.1, 0.12); return t; });
  return { lab, glass, rims, clouds, rain, water, ball, ruler, bar, tips };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [STAGE_X, 0, 0]);
  const burst = buildSunburst([STAGE_X, 2, -12], 26); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(40, 0.2, 30); floor.position.y = -0.1; st.add(floor);
  const speakers = [-1, 1].map((s) => {
    const g = grp(st, [s * 2.6, 0, -1.2]);
    const b = mesh(BOX, lam({ color: C.ink }), g); b.scale.set(1.1, 1.9, 0.9); b.position.y = 0.95;
    const cones = [1.35, 0.55].map((y, i) => { const c = mesh(CYL, lam({ color: i ? C.red : C.yellow }), g); c.rotation.x = Math.PI / 2; c.scale.set(i ? 0.3 : 0.38, 0.1, i ? 0.3 : 0.38); c.position.set(0, y, 0.46); return c; });
    return { g, cones };
  });
  const sci = SCI.map((o, i) => { const r = new ToyRig(o); r.root.position.set(i ? 1.4 : -1.4, 0, -0.2); r.root.scale.setScalar(0.85); r.root.rotation.y = i ? -0.35 : 0.35; st.add(r.root); return r; });
  // the little drop with a face
  const lil = grp(st);
  const lb = mesh(BALL, phong({ color: WATER, shininess: 90, specular: new THREE.Color("#ffffff") }), lil); lb.scale.setScalar(0.42); lb.position.y = 0.42;
  const tip = mesh(new THREE.ConeGeometry(0.3, 0.55, 32), phong({ color: WATER, shininess: 90 }), lil); tip.position.y = 0.95;
  for (const s of [-1, 1]) {
    const e = mesh(BALL, lam({ color: "#ffffff" }), lil); e.scale.set(0.1, 0.13, 0.06); e.position.set(s * 0.14, 0.5, 0.37);
    const p = mesh(BALL, lam({ color: C.ink }), lil); p.scale.set(0.05, 0.065, 0.04); p.position.set(s * 0.14, 0.5, 0.42);
  }
  const smile = mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16, Math.PI), lam({ color: C.ink }), lil); smile.rotation.z = Math.PI; smile.position.set(0, 0.34, 0.4);
  return { st, burst, speakers, sci, lil };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const farm = buildFarm(root), lab = buildLab(root), stage = buildStage(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, farm, lab, stage, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), F = W.farm, L = W.lab, S = W.stage;
  const atFarm = beat === "hook" || beat === "context" || beat === "conflict";
  F.farm.visible = atFarm; L.lab.visible = beat === "turn"; S.st.visible = S.burst.root.visible = beat === "payoff";

  // ---------------- farm ----------------
  // storm cloud: overhead in the hook, rolls in from the left in the context, overhead again for the fall
  const roll = beat === "context" ? lerp(-150, -30, sm(f, T.s1, T.s2 - T.s1 + 30)) : 0;
  F.storm.position.set(IMP[0] + roll, beat === "context" ? -32 : 0, IMP[2] + (beat === "context" ? -40 : 0));
  // the giant drop: hangs in the hook; falls in the conflict (bulge, emerge, accelerate), hits, flattens out
  let dy = 30, dsx = 1, dsy = 1, dropOn = beat === "hook";
  if (beat === "hook") dy = 31 - 1.5 * sm(f, 0, T.s1) + 0.4 * Math.sin(t * 2);
  if (beat === "conflict") {
    dropOn = f < T.hits + 14;
    const u = clamp((f - T.s3 - 4) / (T.hits - T.s3 - 4));
    dy = lerp(52, DR, u * u);
    const stretch = 0.12 * u;                                  // wind shapes it: flatter base, taller
    dsx = 1 - stretch * 0.5; dsy = 1 + stretch;
    if (f >= T.hits) { const v = clamp((f - T.hits) / 14); dsy = lerp(1, 0.05, v); dsx = lerp(1, 2.6, v); dy = DR * dsy; }
  }
  F.drop.visible = dropOn; F.drop.position.set(IMP[0], dy, IMP[2]); F.drop.scale.set(DR * dsx, DR * dsy, DR * dsx);
  F.foam.visible = beat === "conflict" && f >= T.speed - 10; F.foam.rotation.y = t * 3; F.foam.children.forEach((b, i) => b.scale.setScalar((0.16 + 0.08 * Math.abs(Math.sin(t * 9 + i))) * (f >= T.speed - 10 ? 1 : 0)));
  // cloud base bulges down as the drop pushes through (first ~10 s of the story, compressed)
  F.puffs.forEach((p, i) => { const near = Math.hypot(p.position.x, p.position.z + 4) < 22; const b = beat === "conflict" && near ? 9 * Math.sin(clamp((f - T.s3) / 40) * Math.PI) : 0; p.position.y = 47 + rnd(i, 5) * 10 - b; });
  // flood: sheet + white wall + spray race outward from the impact, stop at Kai's hill
  const fl = f >= T.hits && beat === "conflict";
  const ring = fl ? Math.min(53, DR * 1.4 + 160 * (1 - Math.exp(-(f - T.hits) / 26))) : 0;
  F.flood.visible = fl;
  F.sheet.visible = f < T.blasts + 26; F.sheet.scale.set(ring, 0.4 + 1.2 * Math.exp(-(f - T.hits) / 30), ring); F.sheet.position.y = 0.3;
  const wallH = 6 * Math.exp(-(f - T.hits) / 40) + 1.5;
  F.wall.scale.set(ring, ring, wallH * 8); F.wall.position.y = 0.5;
  F.spray.forEach((b, i) => { const a = (i / 40) * Math.PI * 2 + rnd(i, 1) * 0.1; const r = ring * (0.96 + 0.06 * rnd(i, 2)); b.position.set(Math.cos(a) * r, wallH * (0.5 + 0.7 * rnd(i, 3)) * (1 + 0.2 * Math.sin(t * 8 + i)), Math.sin(a) * r); b.scale.setScalar(1.2 + 1.6 * rnd(i, 4) * Math.exp(-(f - T.hits) / 60)); });
  F.mud.visible = fl; F.mud.scale.setScalar(ring * 0.97);
  // the house, porch, chairs and trees get thrown when the wall reaches them
  const hitHouse = T.hits + 12;
  F.parts.forEach((p, i) => { const u = Math.max(0, f - hitHouse) / 30; p.position.set((i - 1) * 6 * u, [0, 2.8, 0][i] + 14 * u - 10 * u * u, [0, 0, 2.6][i] + 22 * u); p.rotation.set(u * (2 + i), u * (i - 1), u * 1.5 * (i % 2 ? 1 : -1)); });
  F.house.visible = !(beat === "conflict" && f > hitHouse + 45);
  F.olds.forEach(({ ch, rig }, i) => {
    const u = beat === "conflict" ? Math.max(0, f - hitHouse - 2) / 30 : 0;
    ch.position.set((i ? 1.15 : -1.15) + (i ? 7 : -7) * u, 0.3 + 16 * u - 9 * u * u, -0.1 + 20 * u);
    ch.rotation.set(beat === "context" || beat === "hook" ? 0.12 * Math.sin(t * 2.4 + i * 1.7) : u * 6, (i ? -0.25 : 0.25), u * 4 * (i ? 1 : -1));
    ch.visible = !(beat === "conflict" && f > hitHouse + 45);
    const look = beat === "context" && f >= T.storm ? { headYaw: i ? 0.6 : 0.9, headNod: -0.15 } : { headYaw: i ? -0.2 : 0.2 };
    rig.pose(mix(GESTURES.sit, look, beat === "conflict" ? GESTURES.cheer : {}, { expr: beat === "conflict" ? "shock" : beat === "hook" ? "shock" : f >= T.storm ? "nervous" : "smile", blink: blinkAt(fc, 4 + i) }));
  });
  F.trees.forEach((tr, i) => { const d = Math.hypot(tr.position.x - IMP[0], tr.position.z - IMP[2]); const hit = fl && ring > d; tr.rotation.z = hit ? Math.min(1.5, (ring - d) * 0.15) * (tr.position.x > 0 ? -1 : 1) : 0; tr.visible = !(hit && ring - d > 14); });

  // ---------------- science column ----------------
  const fill = sm(f, T.six - 10, T.tons - T.six + 10);
  const sq = sm(f, T.squeeze, 34);                   // squeeze: column water -> one ball that grows to "1 km"
  const waterH = 1.6 * fill * (1 - sq);
  L.water.visible = waterH > 0.02; L.water.scale.set(1, Math.max(0.001, waterH), 1); L.water.position.y = 0.2 + waterH / 2;
  L.rain.forEach((d, i) => { const on = f >= T.s2 + 6 && f < T.squeeze; d.visible = on; const y = 8.2 - (((fc - T.s2) * 0.25 + rnd(i, 5) * 8) % 8); d.position.y = Math.max(0.3 + waterH, y); });
  L.glass.visible = sq < 0.9; (L.glass.material as THREE.MeshPhongMaterial).opacity = 0.22 * (1 - sq);
  L.rims.forEach((r) => (r.visible = sq < 0.6)); L.clouds.visible = sq < 0.6; L.clouds.scale.set(1 - 0.6 * sq, 1, 1 - 0.6 * sq);
  const grow = sm(f, T.km - 10, 26);
  const br = sq * lerp(1.4, 4.2, grow);
  L.ball.visible = sq > 0.01; L.ball.scale.setScalar(Math.max(0.001, br) * (1 + 0.03 * Math.sin(t * 7))); L.ball.position.set(0, 1.2 + 3 * sq + 1.8 * grow, 0);
  L.ruler.visible = fill > 0.05 && sq < 0.3; L.bar.scale.y = Math.max(0.01, waterH); L.bar.position.y = 0.2 + waterH / 2; L.tips[0].position.y = 0.2; L.tips[1].position.y = 0.2 + waterH;

  // ---------------- stage ----------------
  const beatPulse = 1 + 0.12 * Math.max(0, Math.sin(((f - T.s4) / 15) * Math.PI * 2)) * (f >= T.hell ? 2 : 1);
  S.speakers.forEach((sp) => sp.cones.forEach((c, i) => c.scale.set((i ? 0.3 : 0.38) * beatPulse, 0.1, (i ? 0.3 : 0.38) * beatPulse)));
  S.sci.forEach((r, i) => r.pose(mix(f < T.call ? mix(GESTURES.think, { headTilt: i ? 0.2 : -0.2 }) : f < T.drop ? GESTURES.shrug : mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6.3)) }),
    { expr: f < T.call ? "nervous" : f < T.drop ? "dazed" : "laugh", blink: blinkAt(fc, 8 + i) })));
  const lu = clamp((f - (T.drop - 12)) / 12);
  S.lil.visible = f >= T.drop - 12;
  const squash = f >= T.drop ? 1 - 0.35 * Math.exp(-(f - T.drop) / 4) * Math.abs(Math.cos((f - T.drop) * 0.6)) : 1;
  S.lil.position.set(0, lerp(6, 0, lu * lu), 2.6); S.lil.scale.set(0.9 * (2 - squash), 0.9 * squash, 0.9 * (2 - squash));

  // ---------------- Kai ----------------
  let kp: V3 = [2.6, 0, 2.3], ky = -0.35, kpose = {}, kexpr: string = "grin", ks = 0.8;
  if (beat === "hook") { kp = [2.15, 0, 5.0]; ky = 0.2; kpose = { armR: [1.2, 1.6, 0.3] as V3, armL: [0.5, 0.3, 1.8] as V3, headNod: -0.35, headYaw: -0.3 }; kexpr = "shock"; }
  else if (beat === "context") { kp = [2.1, 0, 3.4]; ky = -0.3; kpose = f >= T.storm ? mix(GESTURES.point, { armR: [1.4, 0.9, 0.05] as V3, headYaw: 0.6 }) : mix(idle(t, 2), GESTURES.wave); kexpr = f >= T.storm ? "nervous" : "grin"; }
  else if (beat === "turn") { kp = [LAB_X + 1.1, 0, 4.4]; ky = -0.35; ks = 0.95;
    kpose = f < T.tons ? mix(GESTURES.point, { armR: [1.2, 0.3, 0.1] as V3, headYaw: 0.4 }) : f < T.squeeze ? mix(GESTURES.shrug) : f < T.km ? { armL: [0.8, 0.4, 1.5] as V3, armR: [0.8, 0.4, 1.5] as V3 } : mix(GESTURES.cheer);
    kexpr = f < T.tons ? "grin" : f < T.squeeze ? "shock" : f < T.km ? "focused" : "victory";
    if (f >= T.km) kp = [LAB_X + 1.5 + 1.0 * sm(f, T.km - 10, 26), 0, 4.4 + 1.2 * sm(f, T.km - 10, 26)]; }
  else if (beat === "conflict") { kp = [KAI_HILL[0], 0.55, KAI_HILL[2]]; ky = -0.2; ks = 0.85;
    kpose = f < T.hits ? mix(GESTURES.point, { armR: [1.6, 0.7, 0.1] as V3, headYaw: 0.2 }) : { armL: [0.6, 0.5, 2.3] as V3, armR: [0.6, 0.5, 2.3] as V3, headTilt: 0.1 * Math.sin(t * 18) };
    kexpr = f < T.hits ? "shock" : "panic"; }
  else { kp = [STAGE_X, 0, 0.6]; ky = 0; ks = 0.95;
    kpose = f < T.call ? mix(GESTURES.shrug) : f < T.drop ? mix(GESTURES.point, { armR: [1.3, 1.2, 0.1] as V3 }) : mix(GESTURES.cheer, { bob: 0.08 * Math.abs(Math.sin(t * 6.3)), headNod: 0.15 * Math.sin(t * 12.6) });
    kexpr = f < T.call ? "dazed" : f < T.drop ? "grin" : "laugh"; }
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 7 }));

  // ---------------- camera + look ----------------
  const c = camAt(f);
  const shake = beat === "conflict" && f >= T.hits ? 0.35 * Math.exp(-(f - T.hits) / 20) * Math.sin(f * 2.7) : 0;
  const k = kick(f, T.tons, 0.05) + kick(f, T.km, 0.05) + kick(f, T.drop, 0.06);
  c.pos = [c.pos[0] + shake, c.pos[1] + k + shake * 0.6, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.05 : beat === "conflict" ? -0.04 + shake * 0.1 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, beat === "conflict" ? [0, 0, -20] : c.look, [0.4, 0.9, 0.5], beat === "conflict" ? 60 : beat === "hook" ? 30 : 9);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const GiantDrop: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  const fallLines = beat === "conflict" && f >= T.speed - 4 && f < T.hits;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 46, near: 0.1, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {fallLines && <SpeedLines f={f} cx={540} cy={560} hole={470} opacity={0.55} />}
      {/* hook */}
      {beat === "hook" && <Card x={540} y={250} text={"A WHOLE STORM…\nIN ONE DROP?!"} size={104} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {/* context */}
      {beat === "context" && f < T.storm && <Card x={540} y={260} text={"MIDSUMMER.\nHOT. QUIET."} size={96} bg={C.paper} rot={3} t={(f - T.s1 - 6) / 7} />}
      {beat === "context" && f >= T.storm && <Card x={540} y={260} text={"STORM INCOMING ⛈"} size={96} bg={C.red} color={C.paper} rot={-3} t={(f - T.storm) / 7} />}
      {/* turn */}
      {beat === "turn" && f >= T.six && f < T.tons && <Card x={540} y={260} text={"= 6 CM OF RAIN"} size={104} bg={C.paper} rot={-3} t={(f - T.six) / 7} />}
      {beat === "turn" && f >= T.tons && f < T.squeeze && <Card x={540} y={260} text={"600,000,000\nTONS OF WATER"} size={100} bg={C.yellow} rot={3} t={(f - T.tons) / 7} />}
      {beat === "turn" && f >= T.squeeze && f < T.km && <Card x={540} y={260} text={"SQUEEZE IT…"} size={110} bg={C.paper} rot={-3} t={(f - T.squeeze) / 7} />}
      {beat === "turn" && f >= T.km && <Card x={540} y={260} text={"ONE DROP\n1 KM WIDE"} size={110} bg={C.red} color={C.paper} rot={-3} t={(f - T.km) / 7} />}
      {/* conflict */}
      {beat === "conflict" && f >= T.speed && f < T.hits && <Card x={540} y={250} text={"200 M/S"} size={130} bg={C.red} color={C.paper} rot={-4} t={(f - T.speed) / 6} />}
      {beat === "conflict" && f >= T.flat && <Card x={540} y={260} text={"FLATTENED\nFOR 20 KM"} size={110} bg={C.yellow} rot={3} t={(f - T.flat) / 7} />}
      <SfxPop f={f} text="KA-SPLOOSH!" at={T.hits} len={30} x={540} y={720} w={820} rot={-6} />
      {/* payoff */}
      {beat === "payoff" && f < T.call && <Card x={540} y={260} text={"SCIENTISTS: ???"} size={104} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.call && f < T.hell && <Card x={540} y={270} text={"THE\n\"SKRILLEX STORM\""} size={104} bg={C.red} color={C.paper} rot={3} t={(f - T.skrillex + 4) / 7} />}
      {beat === "payoff" && f >= T.hell && <Card x={540} y={270} text={"ONE HELL\nOF A DROP 🎧"} size={118} bg={C.blue} color={C.paper} rot={-3} t={(f - T.hell) / 7} />}
      <SfxPop f={f} text="WUB WUB!" at={T.drop} len={22} x={760} y={640} w={560} rot={8} />
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s1 - 8 && f < T.s1 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <InkySplash f={f} at={T.s1} />
      <SfxSmash f={f} text="SCIENCE!" at={T.s2} />
      <SfxSmash f={f} text="IT FALLS!" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

// "Why planes leave white lines in the sky" (hidden-reason format, ~24 s). Theme C.
// Sets: a hill under a red sky (a jet draws two white lines; Kai: "not smoke!"), a giant engine cutaway (fuel in ->
// hot water vapour out), the cold sky at cruising height (thermometer dives to -40, vapour puffs freeze into ice
// crystals), a blue sky with two jets (dry air: the line vanishes; humid air: it lingers) and a yellow stage (the
// lines spread into real clouds).
// Colour script: HOOK red -splash-> paper (engine) -SFX "BRRR!"-> night (-40 °C) -SFX "DRY vs HUMID"-> blue -splash-> yellow.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig } from "../../toys/rig";
import { blinkAt, mix, GESTURES, idle } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, InkySplash, Card } from "../../theme/kit";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, glass, flat, noInk, camCut, cloud } from "../../theme/build";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const CONTRAIL_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const X0 = 300, X1 = 600, X2 = 900, X3 = 1200;
const VAP = "#e8f4ff";

const K: Key[] = [
  { f: 0, pos: [0.3, 1.2, 7.0], look: [0.2, 3.6, -6], fov: 44 },
  { f: T.cloud, pos: [0.2, 1.2, 6.6], look: [-0.2, 3.8, -6], fov: 44 },
  { f: T.s1 - 1, pos: [0.1, 1.2, 6.3], look: [-0.5, 3.9, -6], fov: 44 },
  { f: T.s1, pos: [X0 + 1.4, 2.2, 9.5], look: [X0 - 0.2, 1.3, 0], fov: 42 },
  { f: T.vapour, pos: [X0 + 0.6, 2.1, 9.0], look: [X0 - 0.6, 1.3, 0], fov: 42 },
  { f: T.s2 - 1, pos: [X0 + 0.4, 2.1, 8.8], look: [X0 - 0.7, 1.3, 0], fov: 42 },
  { f: T.s2, pos: [X1 + 1.0, 2.0, 9.4], look: [X1 - 0.2, 1.1, 0], fov: 42 },
  { f: T.freezes - 6, pos: [X1 + 0.4, 2.0, 8.8], look: [X1 - 0.6, 1.2, 0], fov: 42 },
  { f: T.s3 - 1, pos: [X1 + 0.1, 2.0, 8.4], look: [X1 - 0.9, 1.2, 0], fov: 42 },
  { f: T.s3, pos: [X2, 2.6, 12], look: [X2, 2.6, 0], fov: 44 },
  { f: T.s4 - 1, pos: [X2, 2.6, 11.4], look: [X2, 2.6, 0], fov: 44 },
  { f: T.s4, pos: [X3 + 0.2, 1.8, 8.2], look: [X3, 2.4, 0], fov: 46 },
  { f: T.total, pos: [X3 + 0.1, 1.6, 7.4], look: [X3, 2.5, 0], fov: 46 },
];

/** toon jet facing +x, ~3 m long */
function makeJet(parent: THREE.Object3D, at: V3, s = 1) {
  const g = grp(parent, at); g.scale.setScalar(s);
  const body = mesh(CYL, phong({ color: "#ffffff", shininess: 90 }), g); body.rotation.z = Math.PI / 2; body.scale.set(0.22, 2.6, 0.22);
  const nose = mesh(BALL, phong({ color: "#ffffff", shininess: 90 }), g); nose.scale.set(0.35, 0.22, 0.22); nose.position.x = 1.3;
  const tailc = mesh(BALL, phong({ color: "#ffffff" }), g); tailc.scale.set(0.3, 0.2, 0.2); tailc.position.x = -1.3;
  const stripe = mesh(CYL, lam({ color: C.red }), g); stripe.rotation.z = Math.PI / 2; stripe.scale.set(0.225, 2.2, 0.225); stripe.position.y = -0.02; stripe.scale.y = 2.2;
  const win = mesh(BOX, flat(C.blue), g); win.scale.set(1.8, 0.05, 0.46); win.position.y = 0.08;
  const wing = mesh(BOX, lam({ color: "#dfe6ee" }), g); wing.scale.set(0.7, 0.05, 2.8); wing.position.set(0.05, -0.05, 0); wing.rotation.y = 0.35;
  const fin = mesh(BOX, lam({ color: C.red }), g); fin.scale.set(0.45, 0.6, 0.05); fin.position.set(-1.2, 0.35, 0);
  const tp = mesh(BOX, lam({ color: "#dfe6ee" }), g); tp.scale.set(0.3, 0.04, 1.0); tp.position.set(-1.25, 0.05, 0);
  const engines: V3[] = [];
  for (const z of [-0.75, 0.75]) { const e = mesh(CYL, lam({ color: "#9aa4b0" }), g); e.rotation.z = Math.PI / 2; e.scale.set(0.1, 0.45, 0.1); e.position.set(0.15, -0.18, z); engines.push([-0.1, -0.18, z]); }
  return { g, engines };
}

/** a contrail: puffs behind each engine; age grows size; life = how long a puff survives (frames, Infinity = lingers) */
function makeTrail(parent: THREE.Object3D, n = 70) {
  const puffs = Array.from({ length: n }, () => { const m = noInk(new THREE.Mesh(BALL, new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.95 }))); parent.add(m); return m; });
  return puffs;
}
function layTrail(puffs: THREE.Mesh[], head: V3, dir: V3, f: number, born: number, opt: { gap?: number; life?: number; grow?: number; r0?: number; spread?: number }) {
  const gap = opt.gap ?? 0.35, life = opt.life ?? 1e9, grow = opt.grow ?? 0.004, r0 = opt.r0 ?? 0.07;
  puffs.forEach((p, i) => {
    const age = i * 1.0; // frames since emitted (one puff per frame of travel)
    const emitted = f - born >= age;
    const fade = clamp(1 - (age - life * 0.6) / (life * 0.4));
    p.visible = emitted && age < life;
    const r = r0 + grow * age + (opt.spread ?? 0) * age * age * 0.0004;
    p.position.set(head[0] - dir[0] * gap * i, head[1] - dir[1] * gap * i + (rnd(i, 3) - 0.5) * 0.02, head[2] - dir[2] * gap * i);
    p.scale.setScalar(r * (0.85 + 0.3 * rnd(i, 1)));
    (p.material as THREE.MeshLambertMaterial).opacity = 0.95 * fade;
  });
}

function buildHook(root: THREE.Object3D) {
  const set = grp(root);
  const hill = mesh(BALL, lam({ color: "#5cc45a" }), set); hill.scale.set(9, 1.5, 6); hill.position.set(0, -1.2, 2);
  cloud(set, [-3.5, 2.2, -6], 0.9); cloud(set, [3.8, 1.6, -7], 1.1);
  const jet = makeJet(set, [0, 5, -6], 1.5);
  const trails = [makeTrail(set), makeTrail(set)];
  return { set, jet, trails };
}

function buildEngine(root: THREE.Object3D, X: number) {
  const set = grp(root, [X, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#e8dcc4" }), set); floor.scale.set(30, 0.2, 20); floor.position.y = -0.1;
  const eng = grp(set, [0.0, 1.4, -0.6]); eng.rotation.y = -0.55;
  const shell = noInk(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.65, 2.6, 40, 1, true), glass(0.22))); shell.rotation.z = Math.PI / 2; eng.add(shell);
  const rimF = mesh(new THREE.TorusGeometry(0.8, 0.06, 10, 40), lam({ color: "#9aa4b0" }), eng); rimF.rotation.y = Math.PI / 2; rimF.position.x = 1.3;
  const rimB = mesh(new THREE.TorusGeometry(0.65, 0.05, 10, 40), lam({ color: "#9aa4b0" }), eng); rimB.rotation.y = Math.PI / 2; rimB.position.x = -1.3;
  const fan = grp(eng, [1.15, 0, 0]);
  for (let i = 0; i < 10; i++) { const b = mesh(BOX, lam({ color: "#5a6470" }), fan); b.scale.set(0.04, 0.7, 0.14); b.rotation.x = (i / 10) * Math.PI * 2; b.position.set(0, 0.35 * Math.cos((i / 10) * Math.PI * 2 - Math.PI / 2) * 0, 0); b.geometry = BOX; b.position.y = 0; b.translateY(0.38); }
  const hub = mesh(BALL, lam({ color: C.ink }), eng); hub.scale.set(0.2, 0.2, 0.2); hub.position.x = 1.2;
  const core = mesh(CYL, lam({ color: "#5a6470" }), eng); core.rotation.z = Math.PI / 2; core.scale.set(0.22, 1.6, 0.22);
  const flame = mesh(new THREE.ConeGeometry(0.28, 0.9, 20), flat("#ff8c1a"), eng); flame.rotation.z = Math.PI / 2; flame.position.x = -0.6;
  const flame2 = mesh(new THREE.ConeGeometry(0.16, 0.6, 20), flat(C.yellow), eng); flame2.rotation.z = Math.PI / 2; flame2.position.x = -0.55;
  const drops = Array.from({ length: 8 }, () => mesh(BALL, lam({ color: C.yellow }), eng));
  const puffs = Array.from({ length: 16 }, () => { const m = noInk(new THREE.Mesh(BALL, new THREE.MeshLambertMaterial({ color: VAP, transparent: true, opacity: 0.9 }))); eng.add(m); return m; });
  return { set, eng, fan, flame, flame2, drops, puffs };
}

function hexFlake() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(BOX, flat("#ffffff")); b.scale.set(0.5, 0.06, 0.02); b.rotation.z = (i * Math.PI) / 3; g.add(b); }
  const c = new THREE.Mesh(new THREE.CircleGeometry(0.12, 6), flat("#cfe8ff")); c.position.z = 0.012; g.add(c);
  return noInk(g);
}

function buildCold(root: THREE.Object3D) {
  const e = buildEngine(root, X1);
  (e.set.children[0] as THREE.Mesh).visible = false; // no floor up here
  cloud(e.set, [1.6, 0.0, -1.2], 0.9, "#c9d3e3"); cloud(e.set, [-2.6, -0.4, -1.6], 1.0, "#c9d3e3");
  const ped = cloud(e.set, [1.4, -0.55, 1.8], 0.6, "#dfe6f2");
  // thermometer
  const th = grp(e.set, [-1.3, 0.1, 1.8]);
  const tube = noInk(new THREE.Mesh(CYL, glass(0.35))); tube.scale.set(0.09, 1.6, 0.09); tube.position.y = 0.8; th.add(tube);
  const bulb = mesh(BALL, flat(C.red), th); bulb.scale.setScalar(0.16);
  const liquid = new THREE.Mesh(CYL, flat(C.red)); liquid.scale.set(0.05, 1, 0.05); th.add(liquid);
  const flakes = Array.from({ length: 16 }, () => { const h = hexFlake(); e.eng.add(h); return h; });
  return { ...e, ped, th, bulb, liquid, flakes };
}

function buildSkies(root: THREE.Object3D) {
  const set = grp(root, [X2, 0, 0]);
  cloud(set, [-2.6, 0.2, -3], 0.9); cloud(set, [2.4, -0.2, -4], 1.1);
  const jA = makeJet(set, [0, 4.6, -2], 0.55), jB = makeJet(set, [0, 1.3, -2], 0.55);
  const tA = [makeTrail(set), makeTrail(set)], tB = [makeTrail(set), makeTrail(set)];
  return { set, jA, jB, tA, tB };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [X3, 0, 0]);
  const burst = buildSunburst([X3, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const lines = [0, 1, 2].map(() => Array.from({ length: 26 }, () => { const m = noInk(new THREE.Mesh(BALL, new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.95 }))); st.add(m); return m; }));
  return { st, burst, lines };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const hook = buildHook(root), eng = buildEngine(root, X0), cold = buildCold(root), skies = buildSkies(root), stage = buildStage(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, hook, eng, cold, skies, stage, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f);
  const { hook, eng, cold, skies, stage } = W;
  hook.set.visible = beat === "hook"; eng.set.visible = beat === "context"; cold.set.visible = beat === "conflict";
  skies.set.visible = beat === "turn"; stage.st.visible = stage.burst.root.visible = beat === "payoff";

  // hook: the jet crosses the sky and draws two lines
  const jx = lerp(3.2, -2.6, clamp(f / (T.s1 + 20)));
  hook.jet.g.position.set(jx, 5.0, -6); hook.jet.g.rotation.set(0, Math.PI, 0.03 * Math.sin(t * 2));
  hook.trails.forEach((tr, k) => { const e = hook.jet.engines[k]; layTrail(tr, [jx + 0.15, 5.0 + e[1] * 1.5, -6 - e[2] * 1.5], [-1, 0, 0], f - 40, -1e9, { gap: 0.2, grow: 0.003, r0: 0.08, life: 1e9 }); });

  // engine (context + conflict): fan spins, fuel drops in, vapour puffs out of the back
  for (const E of [eng, cold]) {
    E.fan.rotation.x = t * 14;
    const fl = 1 + 0.15 * Math.sin(t * 30);
    E.flame.scale.set(1, fl, 1); E.flame2.scale.set(1, 1 + 0.2 * Math.sin(t * 37), 1);
    E.drops.forEach((d, i) => { const u = (fc * 0.04 + i / 8) % 1; d.position.set(lerp(3.0, 1.2, u), 0.15 * Math.sin(i), 0); d.scale.setScalar(0.08); d.visible = E === eng && f >= T.fuel - 6; });
  }
  eng.puffs.forEach((p, i) => {
    const u = (fc * 0.025 + i / 16) % 1;
    p.position.set(-1.3 - u * 3.2, (rnd(i, 1) - 0.5) * 0.5 * u, (rnd(i, 2) - 0.5) * 0.4 * u);
    p.scale.setScalar(0.1 + 0.25 * u); p.visible = f >= T.vapour - 10;
    (p.material as THREE.MeshLambertMaterial).opacity = 0.9 * (1 - u * 0.5);
  });
  // cold: thermometer dives to -40, puffs freeze into hex crystals past the freeze line
  const dive = sm(f, T.colder - 6, T.minus - T.colder + 24);
  const lvl = lerp(1.3, 0.12, dive);
  cold.liquid.scale.y = lvl; cold.liquid.position.y = lvl / 2;
  (cold.liquid.material as THREE.MeshBasicMaterial).color.set(dive > 0.7 ? C.blue : C.red);
  (cold.bulb.material as THREE.MeshBasicMaterial).color.set(dive > 0.7 ? C.blue : C.red);
  const freezeOn = f >= T.freezes - 6;
  cold.puffs.forEach((p, i) => {
    const u = (fc * 0.025 + i / 16) % 1;
    p.position.set(-1.3 - u * 3.2, (rnd(i, 1) - 0.5) * 0.5 * u, (rnd(i, 2) - 0.5) * 0.4 * u);
    p.scale.setScalar(0.1 + 0.25 * u);
    const frozen = freezeOn && u > 0.25;
    p.visible = !frozen; (p.material as THREE.MeshLambertMaterial).opacity = 0.9;
    const h = cold.flakes[i];
    h.visible = frozen; h.position.copy(p.position); h.position.z += 0.2; h.rotation.y = 0.55; h.rotation.z = t * 2 + i; h.scale.setScalar(0.5 + 0.5 * clamp((u - 0.25) / 0.2));
  });

  // turn: two jets; dry air line vanishes fast, humid air line lingers
  const sx = lerp(4.5, -1.8, clamp((f - T.s3) / (T.s4 - T.s3)));
  skies.jA.g.position.set(sx, 4.6, -2); skies.jA.g.rotation.set(0, Math.PI, 0);
  skies.jB.g.position.set(sx + 0.6, 1.3, -2); skies.jB.g.rotation.set(0, Math.PI, 0);
  skies.tA.forEach((tr, k) => { const e = skies.jA.engines[k]; layTrail(tr, [sx + 0.06, 4.6 + e[1] * 0.55, -2 - e[2] * 0.55], [-1, 0, 0], f, T.s3 - 60, { gap: 0.12, life: 14, r0: 0.05, grow: 0.002 }); });
  skies.tB.forEach((tr, k) => { const e = skies.jB.engines[k]; layTrail(tr, [sx + 0.66, 1.3 + e[1] * 0.55, -2 - e[2] * 0.55], [-1, 0, 0], f, T.s3 - 60, { gap: 0.12, r0: 0.05, grow: 0.0035 }); });

  // payoff: three lines widen into puffy clouds
  const spread = sm(f, T.spread - 10, 40);
  stage.lines.forEach((line, j) => line.forEach((p, i) => {
    const x = -3.2 + i * 0.26, y = 3.0 + j * 0.75 + 0.06 * Math.sin(i * 1.7 + j);
    p.position.set(x, y + spread * 0.25 * Math.sin(i * 2.3 + j * 5), -2.5 - j * 0.6);
    p.scale.setScalar(lerp(0.08, 0.32 + 0.12 * rnd(i, j), spread) * (f >= T.s4 + i ? 1 : 0.0001));
  }));

  // Kai
  let kp: V3 = [-0.45, 0.3, 1.9], ky = -0.15, kpose = {}, kexpr: string = "grin", ks = 0.9;
  if (beat === "hook") { kpose = f < T.smoke ? mix(GESTURES.point, { armR: [2.6, 0.4, 0.1] as V3, headNod: -0.4 }) : mix(GESTURES.point, { armR: [2.4, 0.4, 0.1] as V3, armL: [0.3, 0.6, 1.8] as V3, headNod: -0.3 }); kexpr = f < T.smoke ? "shock" : "grin"; }
  else if (beat === "context") { kp = [X0 + 0.75, 0, 2.6]; ky = -0.5; kpose = f < T.vapour ? mix(GESTURES.point, { armR: [1.4, 0.5, 0.1] as V3, headYaw: -0.4 }) : mix(GESTURES.point, { armL: [1.4, -0.5, 0.1] as V3, headYaw: 0.6 }); kexpr = f < T.vapour ? "focused" : "grin"; }
  else if (beat === "conflict") { kp = [X1 + 1.4, -0.1, 1.8]; ky = -0.5; ks = 0.75; kpose = mix(idle(t, 2), { armL: [0.4, 0.2, 2.4] as V3, armR: [0.4, 0.2, 2.4] as V3, bob: 0.015 * Math.sin(t * 40) }); kexpr = f < T.freezes ? "nervous" : "shock"; }
  else if (beat === "turn") { ks = 0.0001; }
  else { kp = [X3 + 0.4, 0, 1.6]; ky = -0.2; ks = 0.95; kpose = f < T.clouds ? mix(GESTURES.point, { armR: [2.4, 0.4, 0.1] as V3, headNod: -0.3 }) : mix(GESTURES.cheer, { bob: 0.07 * Math.abs(Math.sin(t * 6)) }); kexpr = f < T.clouds ? "grin" : "laugh"; }
  W.kai.root.visible = beat !== "turn";
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 5 }));

  const c = camCut(K, f);
  const k = kick(f, T.freezes, 0.05) + kick(f, T.smoke, 0.03);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "conflict" ? -0.03 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.7], 8);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const Contrail: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 44, near: 0.05, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && f < T.cloud && <Card x={540} y={250} text={"SMOKE? ✗"} size={120} bg={C.paper} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= T.cloud && <Card x={540} y={250} text={"A CLOUD IT\nJUST MADE ☁"} size={108} bg={C.yellow} rot={3} t={(f - T.cloud) / 7} />}
      {beat === "context" && f < T.vapour && <Card x={540} y={250} text={"BURNING\nJET FUEL…"} size={112} bg={C.paper} rot={-3} t={(f - T.s1 - 4) / 7} />}
      {beat === "context" && f >= T.vapour && <Card x={540} y={250} text={"…MAKES HOT\nWATER VAPOUR 💨"} size={100} bg={C.yellow} rot={3} t={(f - T.vapour) / 7} />}
      {beat === "conflict" && f < T.freezes && <Card x={540} y={250} text={f >= T.minus ? "−40°C 🥶" : "CRUISING\nHEIGHT"} size={120} bg={f >= T.minus ? C.blue : C.paper} color={f >= T.minus ? C.paper : C.ink} rot={-3} t={(f - (f >= T.minus ? T.minus : T.s2 + 4)) / 7} />}
      {beat === "conflict" && f >= T.freezes && <Card x={540} y={250} text={"VAPOUR → ICE\nCRYSTALS ❄"} size={104} bg={C.yellow} rot={3} t={(f - T.freezes) / 7} />}
      {beat === "turn" && <Card x={540} y={250} text={f < T.vanish ? "DRY AIR…" : "…GONE IN\nSECONDS"} size={112} bg={C.paper} rot={-3} t={(f - (f < T.vanish ? T.s3 + 4 : T.vanish)) / 7} />}
      {beat === "turn" && <Card x={250} y={560} text={"DRY"} size={74} bg={C.red} color={C.paper} rot={-4} t={(f - T.s3 - 8) / 7} />}
      {beat === "turn" && <Card x={250} y={1110} text={"HUMID"} size={74} bg={C.blue} color={C.paper} rot={4} t={(f - T.vanish) / 7} />}
      {beat === "payoff" && f < T.spread && <Card x={540} y={250} text={"HUMID AIR:\nLINES LINGER"} size={104} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.spread && <Card x={540} y={250} text={"…INTO REAL\nCLOUDS ☁"} size={110} bg={C.red} color={C.paper} rot={3} t={(f - T.spread) / 7} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s1 - 8 && f < T.s1 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <InkySplash f={f} at={T.s1} />
      <SfxSmash f={f} text="BRRR!" at={T.s2} />
      <SfxSmash f={f} text="DRY vs HUMID" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

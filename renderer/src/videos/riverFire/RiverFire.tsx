// "The river that caught fire" (unexpected-history format, ~24 s). Theme C.
// Sets: a burning river under a railway trestle (hook), the same river by day with factories pouring oil and waste
// into it (a fire counter ticks past a dozen), the 1969 fire at night (a fireboat puts it out in 30 minutes, then a
// newspaper spins in), a blue law set (a stamp slams "CLEAN WATER ACT 1972") and a yellow stage (clean river, fish).
// Colour script: HOOK red -splash-> paper (pollution) -SFX "1969!"-> night (fire) -SFX "LAW!"-> blue -splash-> yellow.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig } from "../../toys/rig";
import { blinkAt, mix, GESTURES } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card } from "../../theme/kit";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, flat, noInk, camCut, textPlane } from "../../theme/build";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const RIVERFIRE_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const X0 = 300, X1 = 600, X2 = 900, X3 = 1200;
const CONE = new THREE.ConeGeometry(1, 1, 12);

const K: Key[] = [
  { f: 0, pos: [0.6, 3.2, 7.6], look: [0, 0.7, -0.6], fov: 42 },
  { f: T.first, pos: [0.4, 3.0, 6.8], look: [-0.1, 0.7, -0.6], fov: 42 },
  { f: T.s1 - 1, pos: [0.3, 2.9, 6.5], look: [-0.1, 0.7, -0.6], fov: 42 },
  { f: T.s1, pos: [X0 + 0.5, 2.4, 7.6], look: [X0, 0.8, -0.5], fov: 44 },
  { f: T.dozen, pos: [X0 + 0.2, 2.2, 6.6], look: [X0, 0.8, -0.5], fov: 44 },
  { f: T.s2 - 1, pos: [X0 + 0.1, 2.1, 6.3], look: [X0, 0.8, -0.5], fov: 44 },
  { f: T.s2, pos: [X1 + 0.6, 1.6, 7.4], look: [X1, 0.9, 0], fov: 42 },
  { f: T.news - 1, pos: [X1 + 0.3, 1.6, 6.6], look: [X1, 0.9, 0], fov: 42 },
  { f: T.news, pos: [X1, 1.2, 4.2], look: [X1, 1.2, 0], fov: 42 },
  { f: T.s3 - 1, pos: [X1, 1.2, 3.9], look: [X1, 1.2, 0], fov: 42 },
  { f: T.s3, pos: [X2 + 0.3, 1.9, 7.4], look: [X2, 1.5, 0], fov: 42 },
  { f: T.act, pos: [X2 + 0.1, 1.7, 5.4], look: [X2, 1.0, 0.8], fov: 42 },
  { f: T.s4 - 1, pos: [X2, 1.6, 5.1], look: [X2, 1.0, 0.8], fov: 42 },
  { f: T.s4, pos: [X3 + 0.2, 1.8, 7.2], look: [X3, 1.0, 0], fov: 42 },
  { f: T.total, pos: [X3 + 0.1, 1.6, 6.4], look: [X3, 1.0, 0], fov: 42 },
];

function flames(parent: THREE.Object3D, n: number, spread: [number, number], seed = 0) {
  return Array.from({ length: n }, (_, i) => {
    const g = grp(parent, [(rnd(i, seed) - 0.5) * spread[0], 0, (rnd(i, seed + 1) - 0.5) * spread[1]]);
    const r = mesh(BALL, flat("#ff6a1a"), g); r.scale.set(0.26, 0.2, 0.26); r.position.y = 0.16;
    const rc = mesh(CONE, flat("#ff6a1a"), g); rc.scale.set(0.26, 0.75, 0.26); rc.position.y = 0.52;
    const o = mesh(BALL, flat(C.yellow), g); o.scale.set(0.17, 0.14, 0.17); o.position.set(0, 0.13, 0.14);
    const oc = mesh(CONE, flat(C.yellow), g); oc.scale.set(0.17, 0.45, 0.17); oc.position.set(0, 0.38, 0.14);
    const y = mesh(BALL, flat("#fff4b0"), g); y.scale.set(0.08, 0.07, 0.08); y.position.set(0, 0.1, 0.26);
    const yc = mesh(CONE, flat("#fff4b0"), g); yc.scale.set(0.08, 0.22, 0.08); yc.position.set(0, 0.24, 0.26);
    if (i % 3 === 0) for (let k = 0; k < 3; k++) { const sm = mesh(BALL, lam({ color: "#3a3a3a" }), g); sm.userData.smoke = k; sm.scale.setScalar(0.18); }
    return g;
  });
}
function flicker(fl: THREE.Group[], t: number, amt: number) {
  fl.forEach((g, i) => {
    const s = amt * (0.8 + 0.3 * Math.sin(t * 13 + i * 2.1) + 0.12 * Math.sin(t * 29 + i)); g.scale.set(Math.max(0.001, amt), Math.max(0.001, s), Math.max(0.001, amt)); g.visible = amt > 0.02;
    g.children.forEach((c) => { const k = c.userData.smoke; if (k === undefined) return; const u = (t * 0.5 + k / 3 + i * 0.13) % 1; c.position.set(0.15 * Math.sin(u * 6 + i), 1.0 + u * 1.6, 0); c.scale.setScalar(0.12 + 0.3 * u); });
  });
}

function buildRiver(parent: THREE.Object3D, X: number, water: string, opt: { trestle?: boolean; factories?: boolean }) {
  const set = grp(parent, [X, 0, 0]);
  const riv = mesh(BOX, phong({ color: water, shininess: 60 }), set); riv.scale.set(30, 0.1, 4); riv.position.set(0, -0.05, -0.5);
  for (const z of [-3.5, 2.4]) { const b = mesh(BOX, lam({ color: "#6f9a4a" }), set); b.scale.set(30, 0.5, 2); b.position.set(0, 0.0, z + (z < 0 ? 0 : 0.1)); }
  if (opt.trestle) {
    const tr = grp(set, [0, 0, -0.5]);
    const deck = mesh(BOX, lam({ color: "#5a3a22" }), tr); deck.scale.set(0.5, 0.18, 5); deck.position.set(-1.2, 2.2, 0);
    const rail = mesh(BOX, lam({ color: C.ink }), tr); rail.scale.set(0.35, 0.06, 5); rail.position.set(-1.2, 2.33, 0);
    for (const z of [-1.6, 0, 1.6]) for (const x of [-1.4, -1.0]) { const p = mesh(BOX, lam({ color: "#5a3a22" }), tr); p.scale.set(0.08, 2.3, 0.08); p.position.set(x, 1.1, z); }
    for (const z of [-0.8, 0.8]) { const xb = mesh(BOX, lam({ color: "#6b4a2e" }), tr); xb.scale.set(0.05, 2.2, 0.05); xb.position.set(-1.2, 1.1, z); xb.rotation.x = 0.6; }
  }
  const out: THREE.Mesh[] = [];
  if (opt.factories) {
    for (const [x, h] of [[-2.2, 1.6], [-0.4, 2.2], [1.5, 1.4]] as const) {
      const fb = mesh(BOX, lam({ color: "#9a8f86" }), set); fb.scale.set(1.3, h, 1.0); fb.position.set(x, 0.25 + h / 2, -3.3);
      const ch = mesh(CYL, lam({ color: "#6e6560" }), set); ch.scale.set(0.12, 1.2, 0.12); ch.position.set(x + 0.4, 0.25 + h + 0.6, -3.3);
      const pipe = mesh(CYL, lam({ color: "#4a4a4a" }), set); pipe.rotation.x = Math.PI / 2; pipe.scale.set(0.1, 0.9, 0.1); pipe.position.set(x, 0.35, -2.5);
      for (let i = 0; i < 10; i++) { const d = mesh(BALL, phong({ color: "#1a1410", shininess: 90 }), set); d.userData = { x, i }; out.push(d); }
    }
  }
  return { set, riv, out };
}

function makeFish(parent: THREE.Object3D, color: string) {
  const g = grp(parent);
  const b = mesh(BALL, lam({ color }), g); b.scale.set(0.28, 0.14, 0.09);
  const tl = mesh(CONE, lam({ color }), g); tl.scale.set(0.12, 0.18, 0.05); tl.rotation.z = Math.PI / 2; tl.position.x = -0.32;
  const e = mesh(BALL, flat(C.ink), g); e.scale.setScalar(0.025); e.position.set(0.17, 0.04, 0.07);
  return g;
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const hook = buildRiver(root, 0, "#2a2016", { trestle: true, factories: true });
    const hookFl = flames(hook.set, 26, [8, 2.4], 3); hookFl.forEach((g) => (g.position.z -= 0.5));
    const day = buildRiver(root, X0, "#4a3a22", { factories: true });
    const slick = mesh(new THREE.CircleGeometry(1, 40), phong({ color: "#140f0b", shininess: 120 }), day.set); slick.rotation.x = -Math.PI / 2; slick.position.set(0, 0.012, -1.1);
    const night = buildRiver(root, X1, "#3a3020", { trestle: true });
    const nFl = flames(night.set, 16, [3.5, 1.8], 7); nFl.forEach((g) => g.position.set(g.position.x - 1.0, 0, g.position.z - 0.4));
    const boat = grp(night.set, [1.6, 0.05, 0.6]);
    { const h = mesh(BOX, lam({ color: C.red }), boat); h.scale.set(1.2, 0.3, 0.5); h.position.y = 0.15; const c = mesh(BOX, lam({ color: C.paper }), boat); c.scale.set(0.5, 0.35, 0.4); c.position.set(0.2, 0.47, 0); const n = mesh(CYL, lam({ color: C.ink }), boat); n.rotation.z = 0.9; n.scale.set(0.05, 0.4, 0.05); n.position.set(-0.35, 0.55, 0); }
    const spray = Array.from({ length: 18 }, () => mesh(BALL, flat("#9fd4ff"), night.set));
    const paper = noInk(textPlane("THE RIVER\nCAUGHT FIRE!", 1.6, 1.1, C.paper, C.ink, 150)); paper.position.set(X1, 1.2, 1.6); root.add(paper);
    // law set
    const law = grp(root, [X2, 0, 0]);
    const lf = mesh(BOX, lam({ color: "#cdd8e6" }), law); lf.scale.set(30, 0.2, 20); lf.position.y = -0.1;
    const bld = grp(law, [0, 0, -3]);
    { const st = mesh(BOX, lam({ color: "#f4f1ea" }), bld); st.scale.set(4, 0.3, 1.6); st.position.y = 0.15; for (let i = 0; i < 6; i++) { const c = mesh(CYL, lam({ color: "#f4f1ea" }), bld); c.scale.set(0.14, 1.6, 0.14); c.position.set(-1.5 + i * 0.6, 1.1, 0.5); } const roof = mesh(BOX, lam({ color: "#f4f1ea" }), bld); roof.scale.set(4, 0.3, 1.6); roof.position.y = 2.05; const dome = mesh(BALL, lam({ color: "#f4f1ea" }), bld); dome.scale.set(1.0, 0.9, 1.0); dome.position.y = 2.25; }
    const desk = mesh(BOX, lam({ color: "#8a5a32" }), law); desk.scale.set(1.8, 0.8, 1.0); desk.position.set(0, 0.4, 0.8);
    const doc = noInk(textPlane("CLEAN\nWATER ACT", 0.9, 0.62, "#ffffff", C.ink, 170)); doc.rotation.x = -Math.PI / 2; doc.position.set(0, 0.815, 0.85); law.add(doc);
    const stamp = grp(law, [0.0, 0.82, 0.85]);
    { const s1 = mesh(BOX, lam({ color: C.red }), stamp); s1.scale.set(0.42, 0.08, 0.3); s1.position.y = 0.05; const s2 = mesh(CYL, lam({ color: C.ink }), stamp); s2.scale.set(0.06, 0.4, 0.06); s2.position.y = 0.3; const s3 = mesh(BALL, lam({ color: C.ink }), stamp); s3.scale.setScalar(0.11); s3.position.y = 0.52; }
    const seal = noInk(new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), flat(C.red))); seal.rotation.x = -Math.PI / 2; seal.position.set(0.25, 0.818, 1.0); law.add(seal);
    // payoff
    const st = grp(root, [X3, 0, 0]);
    const burst = buildSunburst([X3, 1.5, -8], 18); root.add(burst.root);
    const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
    const clean = mesh(BOX, phong({ color: "#3aa0e8", shininess: 90 }), st); clean.scale.set(6, 0.12, 1.6); clean.position.set(-0.6, 0.0, -0.6);
    const fishes = [C.red, "#ff8c1a", C.yellow].map((c) => makeFish(st, c));
    const rod = mesh(CYL, lam({ color: "#5a3a22" }), st); rod.scale.set(0.02, 1.6, 0.02);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, hook, hookFl, day, slick, night, nFl, boat, spray, paper, law, stamp, seal, st, burst, fishes, rod, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f);
  W.hook.set.visible = beat === "hook"; W.day.set.visible = beat === "context"; W.night.set.visible = beat === "conflict";
  W.law.visible = beat === "turn"; W.st.visible = W.burst.root.visible = beat === "payoff";

  flicker(W.hookFl, t, 1);
  // pollution: oil streams out of the pipes, the slick spreads
  W.day.out.forEach((d) => { const { x, i } = d.userData as { x: number; i: number }; const u = ((fc * 0.04 + i / 10) % 1); d.position.set(x, lerp(0.35, 0.02, u * u), lerp(-2.05, -1.6, u)); d.scale.setScalar(0.08); d.visible = f >= T.oil - 20; });
  W.hook.out.forEach((d) => { const { x, i } = d.userData as { x: number; i: number }; const u = ((fc * 0.04 + i / 10) % 1); d.position.set(x, lerp(0.35, 0.02, u * u), lerp(-2.05, -1.6, u)); d.scale.setScalar(0.08); });
  const sl = sm(f, T.oil - 10, T.dozen - T.oil + 20); W.slick.scale.set(lerp(0.3, 4.5, sl), lerp(0.3, 1.4, sl), 1);
  // night fire: burns, fireboat sprays, out by "30 minutes"
  const out = 1 - sm(f, T.thirty - 20, 34);
  flicker(W.nFl, t, out * (f >= T.news - 4 ? 0 : 1));
  W.spray.forEach((s, i) => { const u = ((fc * 0.05 + i / 18) % 1); s.position.set(lerp(1.25, -1.0, u), 0.75 + 1.4 * u * (1 - u) * 2, 0.6 - 0.7 * u); s.scale.setScalar(0.07 + 0.05 * u); s.visible = beat === "conflict" && f >= T.s2 + 10 && f < T.news; });
  W.boat.position.y = 0.05 + 0.03 * Math.sin(t * 3);
  // the newspaper spins in
  const pu = sm(f, T.news, 14);
  W.paper.visible = beat === "conflict" && f >= T.news; W.paper.rotation.set(0, 0, (1 - pu) * Math.PI * 3); W.paper.scale.setScalar(Math.max(0.001, pu));
  // stamp slams at "act"
  const up = f < T.act - 8 ? 1 : f < T.act ? 1 - (f - (T.act - 8)) / 8 : f < T.act + 10 ? 0 : sm(f, T.act + 10, 10);
  W.stamp.position.y = 0.82 + 0.6 * up; W.stamp.position.x = f >= T.act ? 0.25 * (f >= T.act + 10 ? 1 : 0) + 0.25 : 0.25;
  W.seal.visible = f >= T.act;
  // payoff: fish jump in arcs
  W.fishes.forEach((g, i) => { const u = ((fc * 0.022 + i / 3) % 1); g.position.set(-2.2 + i * 1.3 + u * 0.9, -0.1 + 1.3 * Math.sin(u * Math.PI), -0.6); g.rotation.z = lerp(0.9, -0.9, u); g.visible = beat === "payoff" && f >= T.s4 + 6 + i * 6; });

  // Kai
  let kp: V3 = [1.1, 0.25, 2.5], ky = -0.45, kpose = {}, kexpr: string = "shock", ks = 0.9;
  if (beat === "hook") { kpose = f < T.first ? { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3 } : mix(GESTURES.shrug); kexpr = f < T.first ? "shock" : "dazed"; }
  else if (beat === "context") { kp = [X0 + 1.0, 0.25, 2.6]; ky = -0.5; kpose = f < T.dozen ? mix(GESTURES.point, { armR: [1.3, 0.5, 0.1] as V3, headYaw: -0.5 }) : mix(GESTURES.think); kexpr = f < T.dozen ? "focused" : "nervous"; }
  else if (beat === "conflict") { kp = [X1 + 1.25, 0.25, 2.3]; ky = -0.4; kpose = f < T.news ? mix(GESTURES.point, { armR: [1.3, 0.5, 0.1] as V3, headYaw: -0.5 }) : mix(GESTURES.cheer); kexpr = f < T.news ? "nervous" : "shock"; ks = f >= T.news ? 0.0001 : 0.9; }
  else if (beat === "turn") { kp = [X2 + 1.05, 0, 1.0]; ky = -0.5; kpose = f < T.act ? mix(GESTURES.point, { armR: [1.2, 0.4, 0.1] as V3 }) : mix(GESTURES.cheer); kexpr = f < T.act ? "focused" : "victory"; }
  else { kp = [X3 + 0.75, 0, 0.8]; ky = -0.4; ks = 0.95; kpose = f < T.fish ? mix(GESTURES.point, { armR: [1.5, 0.3, 0.3] as V3 }) : mix(GESTURES.cheer, { bob: 0.07 * Math.abs(Math.sin(t * 6)) }); kexpr = f < T.fish ? "grin" : "laugh"; }
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 5 }));
  W.rod.visible = beat === "payoff" && f < T.fish; W.rod.position.set(0.55, 1.4, 0.4); W.rod.rotation.set(0, 0, 0.9);

  const c = camCut(K, f);
  const k = kick(f, T.act, 0.06) + kick(f, T.news, 0.04);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "conflict" ? -0.03 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.7], 7);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const RiverFire: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  const fires = beat === "context" && f >= T.waste ? Math.min(13, 1 + Math.floor((f - T.waste) / 4)) : 0;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.05, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && f < T.first && <Card x={540} y={250} text={"A RIVER…\nON FIRE 🔥"} size={112} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= T.first && <Card x={540} y={250} text={"NOT THE\nFIRST TIME!"} size={112} bg={C.paper} rot={3} t={(f - T.first) / 7} />}
      {beat === "context" && f < T.waste && <Card x={540} y={250} text={"CUYAHOGA RIVER,\nCLEVELAND"} size={96} bg={C.paper} rot={-3} t={(f - T.s1 - 4) / 7} />}
      {beat === "context" && f >= T.waste && <Card x={540} y={250} text={`FIRES: ${fires}${fires >= 13 ? "+" : ""}`} size={124} bg={C.red} color={C.paper} rot={3} t={(f - T.waste) / 7} />}
      {beat === "conflict" && f < T.news && <Card x={540} y={250} text={f < T.thirty ? "JUNE 1969" : "OUT IN\n30 MINUTES"} size={112} bg={C.paper} rot={-3} t={(f - (f < T.thirty ? T.s2 + 4 : T.thirty)) / 7} />}
      {beat === "conflict" && f >= T.news && <Card x={540} y={250} text={f < T.outraged ? "NATIONAL NEWS 📰" : "PEOPLE WERE\nOUTRAGED 😡"} size={104} bg={f < T.outraged ? C.yellow : C.red} color={f < T.outraged ? C.ink : C.paper} rot={3} t={(f - (f < T.outraged ? T.news : T.outraged)) / 7} />}
      {beat === "turn" && <Card x={540} y={250} text={f < T.act ? "1972…" : "CLEAN WATER\nACT ✓"} size={116} bg={f < T.act ? C.paper : C.yellow} rot={-3} t={(f - (f < T.act ? T.s3 + 4 : T.act)) / 7} />}
      <SfxPop f={f} text="STAMP!" at={T.act} len={22} x={380} y={760} w={560} rot={-8} />
      {beat === "payoff" && <Card x={540} y={250} text={f < T.fish ? "TODAY…" : "THE FISH\nARE BACK 🐟"} size={116} bg={f < T.fish ? C.paper : C.red} color={f < T.fish ? C.ink : C.paper} rot={3} t={(f - (f < T.fish ? T.s4 + 4 : T.fish)) / 7} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" || beat === "hook" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s1 - 8 && f < T.s1 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <InkySplash f={f} at={T.s1} />
      <SfxSmash f={f} text="1969!" at={T.s2} />
      <SfxSmash f={f} text="NEW LAW!" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

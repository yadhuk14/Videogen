// "Why petrol pumps stop by themselves" (hidden-reason format, ~21 s). Theme C.
// Sets: a forecourt (car + pump + Kai: the pump clicks off by itself), a giant see-through nozzle standing in a
// see-through fuel tank (fuel flows down the spout, air is sucked in at the tip hole and up a thin tube to a rubber
// diaphragm; fuel rises, covers the hole, the diaphragm yanks, a spring snaps the valve shut), and a yellow stage.
// Colour script: HOOK red (click! no computer?) -SFX "HOW?!"-> paper (tip close-up: just a tiny hole) -Inky splash->
// blue (glass nozzle: fuel out, air in) -SFX "FULL!"-> night (hole covered, suction, CLICK) -Inky splash-> yellow.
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
import { V3, Key, clamp, ss, lerp, kick, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card } from "../../theme/kit";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, glass, flat, noInk, camCut } from "../../theme/build";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const PUMPSTOP_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "turn" : f < T.s4 ? "conflict" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const X0 = 300, X1 = 600;          // cutaway nozzle set, payoff stage
const TIP_Y = -0.6, HOLE_Y = -0.42; // spout tip / sensing hole height (cutaway)
const FUEL = "#ff8c1a";
const CLICK0 = 40;                  // the forecourt pump clicks off (hook)

const K: Key[] = [
  { f: 0, pos: [-1.0, 1.7, 10.5], look: [-1.5, 1.2, 0.8], fov: 40 },
  { f: CLICK0, pos: [-1.1, 1.6, 9.2], look: [-1.5, 1.15, 0.9], fov: 40 },
  { f: T.s1 - 1, pos: [-1.2, 1.5, 8.2], look: [-1.5, 1.1, 1.0], fov: 40 },
  { f: T.s1, pos: [X0 + 0.9, 0.2, 4.2], look: [X0, 0.1, 0], fov: 40 },
  { f: T.tip, pos: [X0 + 0.35, -0.25, 2.3], look: [X0, HOLE_Y, 0], fov: 38 },
  { f: T.s2 - 1, pos: [X0 + 0.25, -0.3, 2.1], look: [X0, HOLE_Y, 0], fov: 38 },
  { f: T.s2, pos: [X0 + 1.2, 0.6, 9.0], look: [X0 - 0.2, 0.4, 0], fov: 42 },
  { f: T.sucks, pos: [X0 + 0.6, 0.0, 4.4], look: [X0, -0.2, 0], fov: 40 },
  { f: T.tube, pos: [X0 + 0.2, 2.0, 4.6], look: [X0 - 0.4, 2.2, 0], fov: 40 },
  { f: T.s3 - 1, pos: [X0 + 0.1, 2.1, 4.8], look: [X0 - 0.4, 2.2, 0], fov: 40 },
  { f: T.s3, pos: [X0 + 1.4, -0.4, 8.2], look: [X0, -0.6, 0], fov: 42 },
  { f: T.covers + 8, pos: [X0 + 0.5, -0.4, 3.8], look: [X0, -0.5, 0], fov: 40 },
  { f: T.noair, pos: [X0 + 0.3, 1.2, 5.2], look: [X0 - 0.3, 1.6, 0], fov: 40 },
  { f: T.yank, pos: [X0 - 0.1, 2.6, 3.6], look: [X0 - 0.5, 2.6, 0], fov: 40 },
  { f: T.click + 10, pos: [X0 - 0.2, 2.5, 3.9], look: [X0 - 0.5, 2.5, 0], fov: 40 },
  { f: T.s4 - 1, pos: [X0 + 0.8, 1.2, 8.0], look: [X0, 0.6, 0], fov: 42 },
  { f: T.s4, pos: [X1 + 0.4, 1.45, 5.0], look: [X1, 1.2, 0], fov: 42 },
  { f: T.total, pos: [X1 - 0.1, 1.35, 4.4], look: [X1, 1.2, 0], fov: 42 },
];

function buildForecourt(root: THREE.Object3D) {
  const set = grp(root);
  const ground = mesh(BOX, lam({ color: "#b9b4a8" }), set); ground.scale.set(60, 0.2, 60); ground.position.y = -0.1;
  for (let i = 0; i < 6; i++) { const l = mesh(BOX, lam({ color: C.yellow }), set); l.scale.set(0.15, 0.02, 3); l.position.set(-6 + i * 3.2, 0.01, 4.5); }
  // car
  const car = grp(set, [0.2, 0, 0]);
  const body = mesh(BOX, phong({ color: C.red, shininess: 80 }), car); body.scale.set(4.4, 0.9, 1.9); body.position.y = 0.75;
  const cab = mesh(BOX, phong({ color: "#9fd0ff", shininess: 120 }), car); cab.scale.set(2.2, 0.75, 1.7); cab.position.set(0.2, 1.55, 0);
  const roof = mesh(BOX, phong({ color: C.red, shininess: 80 }), car); roof.scale.set(2.0, 0.1, 1.72); roof.position.set(0.2, 1.95, 0);
  for (const [x, z] of [[1.4, 0.95], [-1.4, 0.95], [1.4, -0.95], [-1.4, -0.95]]) { const w = mesh(CYL, lam({ color: C.ink }), car); w.rotation.x = Math.PI / 2; w.scale.set(0.42, 0.3, 0.42); w.position.set(x, 0.42, z); const h = mesh(CYL, lam({ color: "#d8d8d8" }), car); h.rotation.x = Math.PI / 2; h.scale.set(0.2, 0.32, 0.2); h.position.set(x, 0.42, z); }
  const flap = mesh(CYL, lam({ color: C.ink }), car); flap.rotation.x = Math.PI / 2; flap.scale.set(0.16, 0.04, 0.16); flap.position.set(-1.6, 1.0, 0.96);
  // pump
  const pump = grp(set, [-2.75, 0, 1.6]);
  const pb = mesh(BOX, lam({ color: C.paper }), pump); pb.scale.set(1.1, 2.3, 0.75); pb.position.y = 1.15;
  const top = mesh(BOX, lam({ color: C.red }), pump); top.scale.set(1.2, 0.35, 0.8); top.position.y = 2.45;
  const disp = mesh(BOX, lam({ color: C.ink }), pump); disp.scale.set(0.8, 0.45, 0.05); disp.position.set(0, 1.75, 0.38);
  const digits = mesh(BOX, flat(C.yellow), pump); digits.scale.set(0.6, 0.18, 0.05); digits.position.set(0, 1.78, 0.4);
  // small nozzle in the filler + hose
  const noz = grp(set, [-1.4, 1.0, 1.02]); noz.rotation.z = 0.5;
  const nh = mesh(BOX, lam({ color: C.ink }), noz); nh.scale.set(0.5, 0.16, 0.16); nh.position.set(-0.45, 0.12, 0.12);
  const ns = mesh(CYL, lam({ color: "#9a9a9a" }), noz); ns.rotation.z = Math.PI / 2; ns.scale.set(0.05, 0.4, 0.05); ns.position.set(-0.05, 0.05, 0.08);
  const trig = mesh(BOX, lam({ color: C.red }), noz); trig.scale.set(0.3, 0.05, 0.1); trig.position.set(-0.45, -0.02, 0.12);
  const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.75, 1.6, 1.98), new THREE.Vector3(-2.4, 0.5, 2.4), new THREE.Vector3(-2.0, 0.9, 1.6), new THREE.Vector3(-1.95, 1.3, 1.2)]);
  mesh(new THREE.TubeGeometry(hose, 40, 0.05, 8), lam({ color: C.ink }), set);
  return { set, trig, digits };
}

function buildCutaway(root: THREE.Object3D) {
  const set = grp(root, [X0, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#d9d2c3" }), set); floor.scale.set(30, 0.2, 20); floor.position.y = -3.1;
  // see-through spout (solid in the context beat, then turns to glass)
  const spoutLen = 2.25 - TIP_Y;
  const spoutSolid = mesh(CYL, lam({ color: "#9a9a9a" }), set); spoutSolid.scale.set(0.28, spoutLen, 0.28); spoutSolid.position.y = TIP_Y + spoutLen / 2;
  const spoutGlass = noInk(new THREE.Mesh(CYL, glass(0.22))); spoutGlass.scale.set(0.28, spoutLen, 0.28); spoutGlass.position.y = TIP_Y + spoutLen / 2; set.add(spoutGlass);
  const tipRim = mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 32), lam({ color: C.ink }), set); tipRim.rotation.x = Math.PI / 2; tipRim.position.y = TIP_Y;
  const hole = mesh(new THREE.CircleGeometry(0.05, 20), flat(C.ink), set); hole.position.set(0, HOLE_Y, 0.285);
  const ring = noInk(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 32), flat(C.red))); ring.position.set(0, HOLE_Y, 0.3); set.add(ring);
  // handle (glass box) + hose + trigger
  const handleGlass = noInk(new THREE.Mesh(BOX, glass(0.2))); handleGlass.scale.set(2.2, 1.0, 0.8); handleGlass.position.set(-0.75, 2.7, 0); set.add(handleGlass);
  const handleSolid = mesh(BOX, lam({ color: C.ink }), set); handleSolid.scale.set(2.2, 1.0, 0.8); handleSolid.position.set(-0.75, 2.7, 0);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.2, 1.0, 0.8)), new THREE.LineBasicMaterial({ color: C.ink })); edges.position.set(-0.75, 2.7, 0); noInk(edges); set.add(edges);
  const hose = mesh(CYL, lam({ color: C.ink }), set); hose.rotation.z = Math.PI / 2; hose.scale.set(0.22, 4, 0.22); hose.position.set(-3.85, 2.75, 0);
  const trigger = grp(set, [-0.1, 2.15, 0]); { const t = mesh(BOX, lam({ color: C.red }), trigger); t.scale.set(1.4, 0.12, 0.3); t.position.x = -0.7; }
  // inside the handle: diaphragm, valve, spring, air tube
  const dia = mesh(CYL, lam({ color: C.yellow }), set); dia.scale.set(0.32, 0.06, 0.32); dia.position.set(-1.3, 3.0, 0);
  const valve = mesh(CYL, lam({ color: C.red }), set); valve.scale.set(0.2, 0.32, 0.2); valve.position.set(0, 2.55, 0);
  const coil = new THREE.CatmullRomCurve3(Array.from({ length: 97 }, (_, i) => { const t = i / 96; return new THREE.Vector3(0.12 * Math.cos(t * Math.PI * 12), t * 0.4, 0.12 * Math.sin(t * Math.PI * 12)); }));
  const spring = grp(set, [0, 2.8, 0]); mesh(new THREE.TubeGeometry(coil, 120, 0.02, 6), lam({ color: "#5a5a5a" }), spring);
  const tubeV = mesh(CYL, lam({ color: C.red }), set); const tvLen = 2.95 - HOLE_Y; tubeV.scale.set(0.045, tvLen, 0.045); tubeV.position.set(0.14, HOLE_Y + tvLen / 2, 0.14);
  const tubeH = mesh(CYL, lam({ color: C.red }), set); tubeH.rotation.z = Math.PI / 2; tubeH.scale.set(0.045, 1.44, 0.045); tubeH.position.set(-0.58, 2.95, 0.14);
  // fuel drops in the spout, air bubbles in the tube, fuel tank
  const drops = Array.from({ length: 26 }, () => mesh(BALL, lam({ color: FUEL }), set));
  const bubbles = Array.from({ length: 14 }, () => mesh(BALL, lam({ color: "#ffffff" }), set));
  const tankGlass = noInk(new THREE.Mesh(BOX, glass(0.16))); tankGlass.scale.set(3.4, 2.6, 2.0); tankGlass.position.set(0, -1.75, 0); set.add(tankGlass);
  const tankEdges = noInk(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 2.6, 2.0)), new THREE.LineBasicMaterial({ color: C.ink }))); tankEdges.position.set(0, -1.75, 0); set.add(tankEdges);
  const fuel = mesh(BOX, phong({ color: FUEL, shininess: 60 }), set); fuel.scale.set(3.3, 1, 1.9);
  const tankTop = mesh(BOX, lam({ color: "#7a7a7a" }), set); tankTop.scale.set(3.4, 0.08, 2.0); tankTop.position.set(0, -0.43, -0.0); tankTop.visible = false;
  return { set, spoutSolid, spoutGlass, hole, ring, handleGlass, handleSolid, edges, trigger, dia, valve, spring, drops, bubbles, tankGlass, tankEdges, fuel };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [X1, 0, 0]);
  const burst = buildSunburst([X1, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const noz = grp(st, [-0.75, 0, -0.2]); noz.rotation.z = 0.0;
  const h = mesh(BOX, lam({ color: C.ink }), noz); h.scale.set(1.0, 0.38, 0.34); h.position.set(-0.1, 1.9, 0);
  const s = mesh(CYL, lam({ color: "#9a9a9a" }), noz); s.scale.set(0.1, 1.2, 0.1); s.position.set(0.35, 1.25, 0);
  const tr = mesh(BOX, lam({ color: C.red }), noz); tr.scale.set(0.7, 0.08, 0.2); tr.position.set(-0.1, 1.62, 0);
  const ped = mesh(CYL, lam({ color: C.red }), st); ped.scale.set(0.5, 0.6, 0.5); ped.position.set(-0.75, 0.3, -0.2);
  return { st, burst, noz };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const fc0 = buildForecourt(root), cut = buildCutaway(root), stage = buildStage(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, fc0, cut, stage, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), Cu = W.cut, S = W.stage;
  W.fc0.set.visible = beat === "hook"; Cu.set.visible = beat === "context" || beat === "turn" || beat === "conflict"; S.st.visible = S.burst.root.visible = beat === "payoff";

  // hook: the pump clicks off by itself
  W.fc0.trig.rotation.z = f >= CLICK0 ? -0.5 * Math.min(1, (f - CLICK0) / 3) : 0;
  (W.fc0.digits.material as THREE.MeshBasicMaterial).color.set(f >= CLICK0 && Math.floor(f / 6) % 2 ? C.red : C.yellow);

  // cutaway: solid -> glass at s2
  const see = beat === "context" ? 0 : 1;
  Cu.spoutSolid.visible = see === 0; Cu.spoutGlass.visible = see === 1;
  Cu.handleSolid.visible = see === 0; Cu.handleGlass.visible = Cu.edges.visible = see === 1;
  [Cu.dia, Cu.valve, Cu.spring].forEach((o) => (o.visible = see === 1));
  Cu.ring.visible = (beat === "context" && f >= T.tip - 4) || (beat === "turn" && f < T.tube) || (beat === "conflict" && f < T.noair + 10);
  Cu.ring.scale.setScalar(1 + 0.2 * Math.sin(t * 9));
  const tankOn = beat !== "context";
  Cu.tankGlass.visible = Cu.tankEdges.visible = Cu.fuel.visible = tankOn;
  // fuel level: low in the turn, rises in the conflict and covers the hole
  const level = beat === "turn" ? lerp(-2.95, -2.6, sm(f, T.s2, T.s3 - T.s2)) : beat === "conflict" ? lerp(-2.6, HOLE_Y + 0.1, sm(f, T.s3, T.covers - T.s3 + 6)) : -2.95;
  const fuelH = level - (-3.0);
  Cu.fuel.scale.y = Math.max(0.01, fuelH); Cu.fuel.position.y = -3.0 + fuelH / 2;
  const shut = beat === "conflict" && f >= T.click;
  const flowing = (beat === "turn" || beat === "conflict") && !shut;
  Cu.drops.forEach((d, i) => {
    const u = ((fc * 0.045 + i / 26) % 1);
    const y = lerp(2.5, Math.max(TIP_Y - 0.6, level), u);
    d.visible = flowing; d.position.set(-0.05 + (rnd(i, 1) - 0.5) * 0.25, y, (rnd(i, 2) - 0.5) * 0.25); d.scale.setScalar(0.07);
  });
  const holeCovered = beat === "conflict" && level >= HOLE_Y - 0.05;
  const airOn = flowing && !holeCovered;
  Cu.bubbles.forEach((b, i) => {
    const u = ((fc * 0.03 + i / 14) % 1);
    const vert = 0.7, p: V3 = u < vert ? [0.14, lerp(HOLE_Y, 2.95, u / vert), 0.14] : [lerp(0.14, -1.3, (u - vert) / (1 - vert)), 2.95, 0.14];
    b.visible = airOn; b.position.set(...p); b.scale.setScalar(0.06);
  });
  // diaphragm yanks, then the valve snaps shut
  const yankU = beat === "conflict" ? sm(f, T.yank - 4, 10) : 0;
  Cu.dia.position.y = 3.0 + 0.12 * yankU; Cu.dia.scale.set(0.32, 0.06 + 0.1 * yankU, 0.32);
  const snap = beat === "conflict" ? clamp((f - T.click) / 3) : 0;
  Cu.valve.position.y = 2.55 - 0.45 * snap;
  Cu.spring.scale.y = 1 + 0.8 * snap;
  Cu.trigger.rotation.z = -0.35 * snap;

  // payoff stage
  S.noz.rotation.z = 0.08 * Math.sin(t * 2); S.noz.position.y = 0.05 * Math.sin(t * 3);

  // Kai
  let kp: V3 = [-0.55, 0, 2.5], ky = -0.2, kpose = {}, kexpr: string = "grin", ks = 0.85;
  if (beat === "hook") { kpose = f < CLICK0 ? mix(idle(t, 2), { armR: [1.0, 0.4, 0.6] as V3, headYaw: -0.5 }) : { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3, bob: f < CLICK0 + 10 ? 0.12 * Math.sin(((f - CLICK0) / 10) * Math.PI) : 0 }; kexpr = f < CLICK0 ? "grin" : "shock"; }
  else if (beat === "context") { kp = [X0 + 1.15, -3.0, 0.6]; ky = -0.3; ks = 1.0; kpose = mix(GESTURES.point, { armR: [1.5, 0.6, 0.1] as V3, headYaw: -0.4 }); kexpr = "focused"; }
  else if (beat === "turn") { kp = [X0 + 1.9, -3.0, 0.9]; ky = -0.45; ks = 1.15; kpose = f < T.tube ? mix(GESTURES.point, { armR: [1.7, 0.4, 0.1] as V3 }) : mix(GESTURES.point, { armR: [2.4, 0.3, 0.1] as V3, headNod: -0.3 }); kexpr = "grin"; }
  else if (beat === "conflict") { kp = [X0 + 1.9, -3.0, 0.9]; ky = -0.45; ks = 1.15; kpose = f < T.click ? mix(GESTURES.think) : mix(GESTURES.cheer); kexpr = f < T.click ? "nervous" : "victory"; }
  else { kp = [X1 + 0.6, 0, 0.4]; ky = -0.25; ks = 0.95; kpose = f < T.shoes ? mix(GESTURES.point, { armR: [1.2, 0.5, 0.1] as V3, headYaw: -0.3 }) : mix(GESTURES.cheer, { bob: 0.07 * Math.abs(Math.sin(t * 6)), legL: 0.3 * Math.sin(t * 6), legR: -0.3 * Math.sin(t * 6) }); kexpr = f < T.shoes ? "grin" : "laugh"; }
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 5 }));

  const c = camCut(K, f);
  const k = kick(f, CLICK0, 0.05) + kick(f, T.click, 0.06) + kick(f, T.covers + 6, 0.03);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "conflict" ? -0.03 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.7], 6);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const PumpStop: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.05, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && f < CLICK0 && <Card x={540} y={250} text={"FILLING UP…"} size={110} bg={C.paper} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= CLICK0 && f < 70 && <Card x={540} y={250} text={"IT STOPPED\nBY ITSELF?!"} size={110} bg={C.yellow} rot={3} t={(f - CLICK0) / 6} />}
      {beat === "hook" && f >= 70 && <Card x={540} y={250} text={"NO COMPUTER\nINSIDE ✗"} size={110} bg={C.paper} rot={-3} t={(f - 70) / 7} />}
      <SfxPop f={f} text="CLICK!" at={CLICK0} len={30} x={420} y={700} w={640} rot={-8} />
      {beat === "context" && <Card x={540} y={250} text={"JUST A\nTINY HOLE"} size={116} bg={C.yellow} rot={-3} t={(f - T.s1 - 4) / 7} />}
      {beat === "turn" && f < T.sucks && <Card x={540} y={250} text={"PETROL OUT ⬇"} size={110} bg={C.paper} rot={-3} t={(f - T.s2 - 4) / 7} />}
      {beat === "turn" && f >= T.sucks && <Card x={540} y={250} text={"AIR SUCKED IN\nTHROUGH THE HOLE"} size={96} bg={C.yellow} rot={3} t={(f - T.sucks) / 7} />}
      {beat === "conflict" && f < T.noair && <Card x={540} y={250} text={"TANK FULL:\nHOLE COVERED"} size={100} bg={C.paper} rot={-3} t={(f - T.covers + 4) / 7} />}
      {beat === "conflict" && f >= T.noair && f < T.click && <Card x={540} y={250} text={"NO AIR =\nSUCTION!"} size={110} bg={C.red} color={C.paper} rot={3} t={(f - T.noair) / 7} />}
      {beat === "conflict" && f >= T.click && <Card x={540} y={250} text={"VALVE: SHUT"} size={116} bg={C.yellow} rot={-3} t={(f - T.click) / 7} />}
      <SfxPop f={f} text="CLICK!" at={T.click} len={24} x={700} y={620} w={560} rot={6} />
      {beat === "payoff" && f < T.shoes && <Card x={540} y={250} text={"SINCE 1939"} size={120} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.shoes && <Card x={540} y={250} text={"SAVES YOUR\nSHOES 👟"} size={118} bg={C.red} color={C.paper} rot={3} t={(f - T.shoes) / 7} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s2 - 8 && f < T.s2 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <SfxSmash f={f} text="HOW?!" at={T.s1} />
      <InkySplash f={f} at={T.s2} />
      <SfxSmash f={f} text="FULL!" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

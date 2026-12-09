// "Why cats love sitting in boxes" (hidden-reason format, ~23 s). Theme C.
// Sets: living room (Kai tapes a square, a cat walks in and sits in it), illusion floor (four pac-man discs make a
// square that isn't there: the cat sits in it), night (the cat hides in a box: a mouse passes, a hawk's shadow sweeps
// over), shelter (two cages: the cat with a box calms down, its stress bar drops) and a yellow stage (box fortress).
// Colour script: HOOK red -splash-> paper (2021 study) -SFX "SO WHY?!"-> night (ambush hunter) -SFX "STUDY!"-> blue
// (shelter) -Inky splash-> yellow (fortress).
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
import { lam, BOX, CYL, BALL, mesh, grp, flat, camCut } from "../../theme/build";
import { makeCat, poseCat, makeMouse, makeBox, Cat } from "../../theme/animals";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const CATBOX_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const X0 = 300, X1 = 600, X2 = 900, X3 = 1200; // illusion floor, night, shelter, stage

const K: Key[] = [
  { f: 0, pos: [-0.2, 1.5, 4.4], look: [-0.15, 0.5, 0], fov: 40 },
  { f: T.sit, pos: [0.0, 1.35, 3.9], look: [0.1, 0.55, 0], fov: 40 },
  { f: T.s1 - 1, pos: [0.0, 1.3, 3.7], look: [0.1, 0.55, 0], fov: 40 },
  { f: T.s1, pos: [X0 + 0.2, 4.0, 3.6], look: [X0, 0.0, -0.2], fov: 42 },
  { f: T.illusion - 10, pos: [X0 + 0.1, 3.6, 3.3], look: [X0, 0.0, -0.15], fov: 42 },
  { f: T.s2 - 1, pos: [X0, 3.4, 3.1], look: [X0, 0.05, -0.1], fov: 42 },
  { f: T.s2, pos: [X1 + 0.3, 0.9, 3.4], look: [X1, 0.45, 0], fov: 40 },
  { f: T.hides, pos: [X1 + 0.2, 1.3, 4.2], look: [X1, 0.35, 0], fov: 40 },
  { f: T.s3 - 1, pos: [X1 + 0.1, 1.5, 4.6], look: [X1, 0.35, 0], fov: 40 },
  { f: T.s3, pos: [X2, 1.6, 5.8], look: [X2, 0.7, 0], fov: 42 },
  { f: T.s4 - 1, pos: [X2, 1.5, 5.4], look: [X2, 0.7, 0], fov: 42 },
  { f: T.s4, pos: [X3 + 0.0, 1.9, 6.6], look: [X3 - 0.15, 1.3, 0], fov: 42 },
  { f: T.total, pos: [X3 - 0.1, 1.7, 5.8], look: [X3 - 0.15, 1.3, 0], fov: 42 },
];

function buildRoom(root: THREE.Object3D) {
  const set = grp(root);
  const floor = mesh(BOX, lam({ color: "#d9a066" }), set); floor.scale.set(14, 0.2, 10); floor.position.y = -0.1;
  for (let i = 0; i < 14; i++) { const b = mesh(BOX, lam({ color: "#c48a52" }), set); b.scale.set(0.02, 0.01, 10); b.position.set(-7 + i, 0.005, 0); }
  const wall = mesh(BOX, lam({ color: C.paper }), set); wall.scale.set(14, 5, 0.2); wall.position.set(0, 2.5, -2.2);
  const skirt = mesh(BOX, lam({ color: C.blue }), set); skirt.scale.set(14, 0.18, 0.05); skirt.position.set(0, 0.09, -2.08);
  const sofa = grp(set, [-1.6, 0, -1.5]);
  const sb = mesh(BOX, lam({ color: C.blue }), sofa); sb.scale.set(1.8, 0.45, 0.8); sb.position.y = 0.3;
  const sk = mesh(BOX, lam({ color: C.blue }), sofa); sk.scale.set(1.8, 0.6, 0.2); sk.position.set(0, 0.7, -0.35);
  // the tape square
  const sq = grp(set, [0, 0.012, 0]);
  const side = 0.9, w = 0.06;
  const strips = [[0, -side / 2, side + w, w], [0, side / 2, side + w, w], [-side / 2, 0, w, side], [side / 2, 0, w, side]].map(([x, z, sx, sz]) => { const s = mesh(BOX, lam({ color: C.red }), sq); s.scale.set(sx, 0.01, sz); s.position.set(x, 0, z); return s; });
  const roll = mesh(new THREE.TorusGeometry(0.08, 0.035, 10, 24), lam({ color: C.red }), set); roll.rotation.x = Math.PI / 2; roll.position.set(0.75, 0.035, 0.5);
  return { set, strips };
}

function buildIllusion(root: THREE.Object3D) {
  const set = grp(root, [X0, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#efe6d2" }), set); floor.scale.set(14, 0.2, 10); floor.position.y = -0.1;
  const a = 0.5, r = 0.2;
  const discs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
    const mid = Math.atan2(sz, -sx);
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 40, mid + Math.PI / 4, Math.PI * 1.5), flat(C.ink));
    d.rotation.x = -Math.PI / 2; d.position.set(sx * a, 0.012, sz * a); set.add(d); return d;
  });
  return { set, discs };
}

function buildNight(root: THREE.Object3D) {
  const set = grp(root, [X1, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#4a5262" }), set); floor.scale.set(14, 0.2, 10); floor.position.y = -0.1;
  const box = makeBox(set, [0, 0, 0], 0.75, 0.42, 0.65);
  const mouse = makeMouse(set);
  const hawk = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(1.6, -0.1); s.lineTo(0.3, -0.05); s.lineTo(0, -0.5); s.lineTo(-0.3, -0.05); s.lineTo(-1.6, -0.1); s.closePath(); return s; })()), flat("#121212"));
  set.add(hawk);
  return { set, box, mouse, hawk };
}

function buildShelter(root: THREE.Object3D) {
  const set = grp(root, [X2, 0, 0]);
  const floor = mesh(BOX, lam({ color: "#cfd8e3" }), set); floor.scale.set(14, 0.2, 10); floor.position.y = -0.1;
  const wall = mesh(BOX, lam({ color: "#e9eef5" }), set); wall.scale.set(14, 5, 0.2); wall.position.set(0, 2.5, -1.3);
  const cages: THREE.Group[] = [], meters: THREE.Mesh[] = [];
  for (const cx of [-0.6, 0.6]) {
    const g = grp(set, [cx, 0, 0]); cages.push(g);
    const base = mesh(BOX, lam({ color: "#ffffff" }), g); base.scale.set(1.0, 0.04, 0.9); base.position.y = 0.02;
    for (let i = 0; i <= 8; i++) { const b = mesh(CYL, lam({ color: C.ink }), g); b.scale.set(0.012, 0.9, 0.012); b.position.set(-0.5 + i * 0.125, 0.47, 0.45); }
    for (const z of [-0.45, 0.45]) { const t = mesh(BOX, lam({ color: C.ink }), g); t.scale.set(1.0, 0.03, 0.03); t.position.set(0, 0.92, z); }
    for (const x of [-0.5, 0.5]) { const t = mesh(BOX, lam({ color: C.ink }), g); t.scale.set(0.03, 0.03, 0.9); t.position.set(x, 0.92, 0); }
    // stress meter above the cage
    const frame = mesh(BOX, lam({ color: C.paper }), g); frame.scale.set(0.8, 0.14, 0.04); frame.position.set(0, 1.18, 0.3);
    const fill = new THREE.Mesh(BOX, flat(C.red)); fill.scale.set(0.74, 0.09, 0.02); fill.position.set(0, 1.18, 0.33); g.add(fill); meters.push(fill);
  }
  const box = makeBox(cages[0], [-0.18, 0.04, -0.12], 0.5, 0.26, 0.45);
  return { set, cages, meters, box };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [X3, 0, 0]);
  const burst = buildSunburst([X3, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const fort = grp(st, [-0.55, 0, -0.4]);
  const body = mesh(BOX, lam({ color: "#c9935a" }), fort); body.scale.set(1.3, 1.0, 1.1); body.position.y = 0.5;
  for (let i = 0; i < 4; i++) for (const z of [-0.5, 0.5]) { const m = mesh(BOX, lam({ color: "#a8743f" }), fort); m.scale.set(0.2, 0.18, 0.12); m.position.set(-0.55 + i * 0.37, 1.09, z); }
  const door = mesh(BOX, flat(C.ink), fort); door.scale.set(0.34, 0.45, 0.02); door.position.set(0, 0.23, 0.56);
  const pole = mesh(CYL, lam({ color: C.ink }), fort); pole.scale.set(0.02, 0.8, 0.02); pole.position.set(0.45, 1.4, 0);
  const flag = mesh(BOX, lam({ color: C.red }), fort); flag.scale.set(0.35, 0.22, 0.01); flag.position.set(0.63, 1.68, 0);
  return { st, burst, fort, flag };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const room = buildRoom(root), ill = buildIllusion(root), night = buildNight(root), shel = buildShelter(root), stage = buildStage(root);
    const cats: Cat[] = [makeCat(root), makeCat(root), makeCat(root, "#7d7f86", "#e8e8e8", "#55575e")];
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, room, ill, night, shel, stage, cats, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f);
  const { room, ill, night, shel, stage } = W;
  room.set.visible = beat === "hook"; ill.set.visible = beat === "context"; night.set.visible = beat === "conflict";
  shel.set.visible = beat === "turn"; stage.st.visible = stage.burst.root.visible = beat === "payoff";

  const [cat, cat2, cat3] = W.cats;
  cat2.root.visible = beat === "turn"; cat3.root.visible = beat === "turn";
  // main cat per beat
  if (beat === "hook") {
    // walks in from the left, steps into the tape square, sits at "sit"
    const u = sm(fc, 0, T.sit - 8);
    cat.root.position.set(lerp(-1.1, -0.05, u), 0, lerp(0.35, -0.1, u));
    const sit = sm(f, T.sit - 6, 10); cat.root.rotation.y = lerp(Math.PI / 2 - 0.25 * u, 0, sit);
    poseCat(cat, { walk: fc * 0.5, walkAmt: u < 1 ? 1 : 0, sit, tail: 0.25 * Math.sin(t * 3), headYaw: 0 });
  } else if (beat === "context") {
    const u = sm(fc, T.s1 + 10, T.illusion - T.s1 - 24);
    cat.root.position.set(X0 + lerp(1.4, 0.0, u), 0, lerp(-0.6, -0.15, u));
    const sit = sm(f, T.illusion - 14, 10); cat.root.rotation.y = lerp(-Math.PI / 2 + 0.5 * u, 0, sit);
    poseCat(cat, { walk: fc * 0.5, walkAmt: u < 1 ? 1 : 0, sit, tail: 0.3 * Math.sin(t * 2.5), headYaw: 0 });
  } else if (beat === "conflict") {
    // hiding in the box: only head + ears peek over the rim, then ducks when the hawk passes
    const duck = f >= T.predators - 4 && f < T.prey - 6 ? sm(f, T.predators - 4, 5) : f >= T.prey - 6 ? 1 - sm(f, T.prey - 6, 5) : 0;
    const pounce = f >= T.prey + 10 ? sm(f, T.prey + 10, 6) : 0;
    cat.root.position.set(X1 + 0.0, -0.05 - 0.22 * duck + 0.08 * pounce, -0.25); cat.root.rotation.y = 0.2 * Math.sin(t * 1.5) * (1 - duck);
    poseCat(cat, { sit: 1, tail: 0, headYaw: f >= T.prey - 6 ? -0.6 : 0.3 * Math.sin(t * 2), headNod: -0.2 });
  } else if (beat === "turn") {
    // shelter: left cat (with box) settles; right cat paces
    cat.root.position.set(X2 - 0.6 - 0.18, 0.02, -0.12 - 0.05); cat.root.rotation.y = 0.4;
    poseCat(cat, { sit: 1, crouch: sm(f, T.calm, 20), tail: 0.15 * Math.sin(t * 1.5) });
    cat.root.position.y = 0.06;
    const pace = Math.sin(t * 2.2);
    cat2.root.position.set(X2 + 0.6 + 0.3 * pace, 0.04, -0.05); cat2.root.rotation.y = Math.cos(t * 2.2) > 0 ? Math.PI / 2 : -Math.PI / 2;
    poseCat(cat2, { walk: fc * 0.6, walkAmt: 1, tail: 0.6 * Math.sin(t * 8), headYaw: 0.4 });
    cat3.root.visible = false;
  } else {
    // payoff: the cat sits on top of the box fortress
    cat.root.position.set(X3 - 0.75, 1.0, -0.4); cat.root.rotation.y = 0.35;
    poseCat(cat, { sit: 1, tail: 0.35 * Math.sin(t * 3), headYaw: 0.2 });
  }
  cat.root.scale.setScalar(beat === "conflict" ? 1.15 : 1);

  // hook: tape square appears strip by strip
  room.strips.forEach((s, i) => (s.visible = f >= i * 3));
  // illusion discs pop in
  ill.discs.forEach((d, i) => d.scale.setScalar(Math.min(1, Math.max(0.001, (f - T.s1 - 2 - i * 3) / 5))));
  // night: mouse runs past (prey), hawk shadow sweeps (predators)
  const mu = clamp((f - T.prey + 12) / 22);
  night.mouse.root.visible = beat === "conflict" && mu > 0 && mu < 1;
  night.mouse.root.position.set(lerp(-1.6, 1.6, mu), 0, 0.55); night.mouse.root.rotation.y = Math.PI / 2;
  const hu = clamp((f - T.predators + 8) / 26);
  night.hawk.visible = beat === "conflict" && hu > 0 && hu < 1;
  night.hawk.position.set(lerp(2.4, -2.4, hu), 1.45 + 0.1 * Math.sin(t * 6), -1.2); night.hawk.rotation.z = 0.15 * Math.sin(t * 6);
  night.hawk.scale.set(0.6, 0.6 * (0.7 + 0.3 * Math.abs(Math.sin(t * 9))), 0.6);
  // shelter stress meters: with box -> drops to low and turns green; without -> stays high and flickers
  const drop = sm(f, T.box, T.calm - T.box + 24);
  const mL = shel.meters[0], mR = shel.meters[1];
  const fl = lerp(1, 0.18, drop); mL.scale.x = 0.74 * fl; mL.position.x = -0.37 * (1 - fl);
  (mL.material as THREE.MeshBasicMaterial).color.set(drop > 0.6 ? "#3ad16a" : C.red);
  const fr = 0.92 + 0.08 * Math.sin(t * 9); mR.scale.x = 0.74 * fr; mR.position.x = -0.37 * (1 - fr);
  // payoff flag flutter
  stage.flag.rotation.y = 0.25 * Math.sin(t * 6);

  // Kai
  let kp: V3 = [0.75, 0, -0.35], ky = -0.5, kpose = {}, kexpr: string = "grin", ks = 0.8;
  if (beat === "hook") { kpose = f < T.sit ? mix(GESTURES.point, { armR: [1.3, 0.4, 0.1] as V3, headYaw: -0.3 }) : { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3 }; kexpr = f < T.sit ? "grin" : "shock"; }
  else if (beat === "context") { kp = [X0 + 0.95, 0, -0.7]; ky = -0.6; kpose = f < T.illusion ? mix(GESTURES.think) : mix(GESTURES.point, { armR: [1.2, 0.5, 0.1] as V3 }); kexpr = f < T.illusion ? "focused" : "shock"; }
  else if (beat === "conflict") { kp = [X1 + 0.95, 0, -0.6]; ky = -0.5; ks = 0.8; kpose = f >= T.predators - 4 && f < T.prey ? { armL: [0.6, 0.6, 2.2] as V3, armR: [0.6, 0.6, 2.2] as V3, sit: 0.3 } : mix(GESTURES.think, { headYaw: -0.4 }); kexpr = f >= T.predators - 4 && f < T.prey ? "nervous" : "focused"; }
  else if (beat === "turn") { kp = [X2 + 0.05, 0, 0.75]; ky = 0; ks = 0.0001; }
  else { kp = [X3 + 0.6, 0, 0.4]; ky = -0.3; ks = 0.95; kpose = f < T.fortress ? mix(GESTURES.point, { armR: [1.3, 0.6, 0.1] as V3, headYaw: -0.4 }) : mix(GESTURES.cheer, { bob: 0.07 * Math.abs(Math.sin(t * 6)) }); kexpr = f < T.fortress ? "grin" : "laugh"; }
  W.kai.root.visible = beat !== "turn";
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(f < 6 ? idle(t, 2) : kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * 5 }));

  const c = camCut(K, f);
  const k = kick(f, T.sit, 0.04) + kick(f, T.illusion, 0.04) + kick(f, T.prey + 10, 0.05);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "conflict" ? -0.03 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.7], 6);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const CatBox: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.05, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {beat === "hook" && f < T.sit && <Card x={540} y={250} text={"JUST TAPE…"} size={116} bg={C.paper} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= T.sit && <Card x={540} y={250} text={"IF IT FITS,\nI SITS"} size={116} bg={C.yellow} rot={3} t={(f - T.sit) / 6} />}
      <SfxPop f={f} text="PLOP!" at={T.sit} len={22} x={330} y={760} w={520} rot={-8} />
      {beat === "context" && f < T.illusion && <Card x={540} y={250} text={"2021 STUDY"} size={120} bg={C.paper} rot={-3} t={(f - T.s1 - 4) / 7} />}
      {beat === "context" && f >= T.illusion && <Card x={540} y={250} text={"THAT SQUARE\nISN'T THERE!"} size={108} bg={C.red} color={C.paper} rot={3} t={(f - T.illusion) / 7} />}
      {beat === "conflict" && f < T.hides && <Card x={540} y={250} text={"AMBUSH\nHUNTER"} size={120} bg={C.yellow} rot={-3} t={(f - T.ambush) / 7} />}
      {beat === "conflict" && f >= T.hides && f < T.prey && <Card x={540} y={250} text={"HIDDEN FROM\nPREDATORS 🦅"} size={100} bg={C.paper} rot={3} t={(f - T.hides) / 7} />}
      {beat === "conflict" && f >= T.prey && <Card x={540} y={250} text={"…AND PREY 🐭"} size={112} bg={C.red} color={C.paper} rot={-3} t={(f - T.prey) / 7} />}
      {beat === "turn" && f < T.box && <Card x={540} y={250} text={"SHELTER STUDY"} size={110} bg={C.paper} rot={-3} t={(f - T.s3 - 4) / 7} />}
      {beat === "turn" && f >= T.box && <Card x={540} y={250} text={"WITH A BOX:\nCALM IN DAYS ✓"} size={100} bg={C.yellow} rot={3} t={(f - T.box) / 7} />}
      {beat === "turn" && <Card x={300} y={480} text={"BOX"} size={70} bg={C.paper} rot={-4} t={(f - T.s3 - 8) / 7} />}
      {beat === "turn" && <Card x={780} y={480} text={"NO BOX"} size={70} bg={C.paper} rot={4} t={(f - T.s3 - 12) / 7} />}
      {beat === "payoff" && f < T.fortress && <Card x={540} y={250} text={"NOT A BOX…"} size={120} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.fortress && <Card x={540} y={250} text={"A FORTRESS 🏰"} size={118} bg={C.red} color={C.paper} rot={3} t={(f - T.fortress) / 7} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s1 - 8 && f < T.s1 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <InkySplash f={f} at={T.s1} />
      <SfxSmash f={f} text="SO WHY?!" at={T.s2} />
      <SfxSmash f={f} text="STUDY!" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

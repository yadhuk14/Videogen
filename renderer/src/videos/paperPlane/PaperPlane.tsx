// "From Paper Plane to Real Plane", a Theme C progressive-build explainer, ~19 s.
// One hero object on a halftone stage; each step adds a part with a pop, Kai points, Inky reacts.
// HOOK red (a paper dart glides... downhill, skids) -SFX "UPGRADE!"-> STEP 1 paper (fuselage + curved wings, air
// pushed down = LIFT arrows) -> STEP 2 night (engines spin up, THRUST arrows) -Inky splash-> STEP 3 blue (ailerons /
// elevator / rudder wiggle: roll, climb, turn) -SFX "STEP 4!"-> STEP 4 yellow sunburst (gear drops, lands, takes off)
// -> freeze + "Now THAT flies.".
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { twoTone } from "../bridge/shade";
import { ToyRig, Pose } from "../../toys/rig";
import { idle, blinkAt, mix, GESTURES } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst, halftoneTexture } from "../../theme/stage";
import { Captions, Inky, YellowCaption } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, yawTo, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card, easeOutBack } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

const FREEZE = T.total, FREEZE_LEN = 45, UNFREEZE = 10;
export const PAPERPLANE_FRAMES = T.total + FREEZE_LEN + UNFREEZE;
const f3dOf = (f: number) => (f < FREEZE ? f : f < FREEZE + FREEZE_LEN ? FREEZE : f - FREEZE_LEN);
const beatAt = (f: number): Beat => (f < T.s2 ? "hook" : f < T.s3 ? "context" : f < T.s4 ? "conflict" : f < T.s5 ? "turn" : "payoff");
const pop = (f: number, at: number, len = 8) => (f < at ? 0 : easeOutBack((f - at) / len));

const HOVER = 1.7;                     // plane height on the stage
const KAI_P: V3 = [-1.5, 0, 3.0];
const KEYS: Record<Beat, Key[]> = {
  hook: [{ f: 0, pos: [3.0, 4.2, 11.5], look: [0, 2.4, 0], fov: 50 }, { f: T.s2 - 1, pos: [3.4, 3.2, 11.0], look: [0, 1.2, 0.5], fov: 50 }],
  context: [{ f: T.s2, pos: [3.6, 4.4, 12.2], look: [0, 1.2, 0.6], fov: 50 }, { f: T.s3 - 1, pos: [3.0, 4.1, 11.4], look: [0, 1.2, 0.6], fov: 50 }],
  conflict: [{ f: T.s3, pos: [6.4, 3.2, 10.0], look: [0, 1.2, 0.6], fov: 50 }, { f: T.s4 - 1, pos: [5.8, 3.0, 9.4], look: [0, 1.2, 0.6], fov: 50 }],
  turn: [{ f: T.s4, pos: [-2.4, 4.6, 11.6], look: [-0.3, 1.3, 0.6], fov: 50 }, { f: T.s5 - 1, pos: [-2.0, 4.3, 11.0], look: [-0.3, 1.3, 0.6], fov: 50 }],
  payoff: [{ f: T.s5, pos: [3.6, 2.8, 11.6], look: [0, 1.1, 0.6], fov: 50 }, { f: T.paper, pos: [3.2, 2.6, 11.0], look: [0, 1.2, 0.6], fov: 50 },
    { f: PAPERPLANE_FRAMES, pos: [3.0, 3.0, 11.0], look: [1.0, 2.2, 0.3], fov: 50 }],
};

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 32, 20);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const pivot = (p: THREE.Object3D, at: V3) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };

/** the paper dart: nose +x, span z, keel down */
function paperDart() {
  const v = (x: number, y: number, z: number) => [x, y, z];
  const N = v(2.1, 0, 0), L = v(-1.9, 0.18, 1.5), R = v(-1.9, 0.18, -1.5), K = v(-1.9, -0.5, 0), Cc = v(-1.9, 0, 0);
  const pos = [...N, ...L, ...Cc, ...N, ...Cc, ...R, ...N, ...Cc, ...K];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, lam({ color: "#fffdf6", side: THREE.DoubleSide })); m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  const fold = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: C.ink })); fold.position.x = 0.1; fold.layers.set(NOINK); grp.add(fold);
  return grp;
}

/** the real plane, built in parts so each step can pop in */
function buildPlane() {
  const root = new THREE.Group();
  const paper = phong({ color: C.paper, shininess: 50 }), blue = phong({ color: C.blue, shininess: 60 }), red = phong({ color: C.red, shininess: 60 });
  const yellow = lam({ color: C.yellow }), ink = lam({ color: C.ink });
  // step 1: fuselage + wings
  const body = new THREE.Group(); root.add(body);
  const fus = mesh(new THREE.CapsuleGeometry(0.38, 3.2, 10, 28), paper, body); fus.rotation.z = Math.PI / 2;
  const stripe = mesh(new THREE.CapsuleGeometry(0.385, 3.0, 10, 28), red, body); stripe.rotation.z = Math.PI / 2; stripe.scale.set(1, 1, 0.3); stripe.position.y = -0.02;
  for (let i = 0; i < 5; i++) { const w = mesh(BALL, lam({ color: "#7fb2e6" }), body); w.scale.set(0.09, 0.09, 0.03); w.position.set(1.0 - i * 0.42, 0.14, 0.36); }
  const cock = mesh(BALL, lam({ color: "#7fb2e6" }), body); cock.scale.set(0.3, 0.18, 0.3); cock.position.set(1.72, 0.2, 0);
  const wings = new THREE.Group(); root.add(wings);
  for (const s of [-1, 1]) {
    const w = mesh(BOX, blue, wings); w.scale.set(1.05, 0.1, 2.5); w.position.set(-0.05, -0.12, s * 1.55); w.rotation.y = s * 0.18;
    const camber = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), blue, wings);
    camber.scale.set(0.52, 0.12, 1.25); camber.position.set(0.02, -0.07, s * 1.55); camber.rotation.y = s * 0.18;
  }
  // step 2: engines (+ fans)
  const engines = new THREE.Group(); root.add(engines);
  const fans: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.25, -0.42, s * 1.35); engines.add(e);
    const nac = mesh(CYL, red, e); nac.rotation.z = Math.PI / 2; nac.scale.set(0.26, 0.95, 0.26);
    const lip = mesh(new THREE.TorusGeometry(0.26, 0.05, 10, 32), yellow, e); lip.rotation.y = Math.PI / 2; lip.position.x = 0.48;
    const fan = new THREE.Group(); fan.position.x = 0.44; e.add(fan); fans.push(fan);
    for (let b = 0; b < 6; b++) { const bl = mesh(BOX, ink, fan); bl.scale.set(0.02, 0.4, 0.06); bl.rotation.x = (b / 6) * Math.PI; }
    const hub = mesh(BALL, yellow, fan); hub.scale.setScalar(0.08);
    const py = mesh(BOX, ink, e); py.scale.set(0.5, 0.2, 0.06); py.position.set(-0.05, 0.24, 0);
  }
  // step 3: tail + control surfaces (pivots at hinge lines)
  const tail = new THREE.Group(); root.add(tail);
  const hstab = mesh(BOX, red, tail); hstab.scale.set(0.55, 0.07, 1.9); hstab.position.set(-1.85, 0.1, 0);
  const fin = mesh(BOX, red, tail); fin.scale.set(0.75, 1.0, 0.07); fin.position.set(-1.85, 0.65, 0); fin.rotation.z = -0.3;
  const ctrl = new THREE.Group(); root.add(ctrl);
  const ail: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const p = pivot(ctrl, [-0.62 + 0.18 * 0.0, -0.1, s * 2.15]); p.rotation.y = s * 0.18; const a = mesh(BOX, yellow, p); a.scale.set(0.28, 0.06, 1.0); a.position.x = -0.14; ail.push(p); }
  const elev = pivot(ctrl, [-2.12, 0.1, 0]); const el = mesh(BOX, yellow, elev); el.scale.set(0.26, 0.05, 1.8); el.position.x = -0.13;
  const rud = pivot(ctrl, [-2.25, 0.7, 0]); const ru = mesh(BOX, yellow, rud); ru.scale.set(0.24, 0.85, 0.05); ru.position.x = -0.12;
  // step 4: landing gear (struts swing down from the belly)
  const gear = new THREE.Group(); root.add(gear);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[1.3, 0], [-0.15, 0.55], [-0.15, -0.55]] as const) {
    const p = pivot(gear, [x, -0.3, z]); legs.push(p);
    const st = mesh(CYL, ink, p); st.scale.set(0.04, 0.55, 0.04); st.position.y = -0.27;
    const wh = mesh(CYL, ink, p); wh.rotation.x = Math.PI / 2; wh.scale.set(0.17, 0.12, 0.17); wh.position.y = -0.58;
    const hubc = mesh(CYL, yellow, p); hubc.rotation.x = Math.PI / 2; hubc.scale.set(0.07, 0.13, 0.07); hubc.position.y = -0.58;
  }
  return { root, body, wings, engines, fans, tail, ctrl, ail, elev, rud, gear, legs };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.7, 0.3, 64), twoTone(new THREE.MeshLambertMaterial({ map: halftoneTexture(C.paper, C.blue, [6, 6]) })));
    stage.position.y = -0.15; stage.receiveShadow = true; root.add(stage);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.08, 8, 64), lam({ color: C.ink })); rim.rotation.x = Math.PI / 2; root.add(rim);
    const clouds = new THREE.Group(); root.add(clouds);
    for (const [x, y, z, s] of [[-6, 5.5, -6, 1.2], [5.5, 6.5, -8, 1.5], [-3, 8, -10, 1.0], [7, 3.5, -4, 0.9]] as const) {
      const cl = new THREE.Group(); cl.position.set(x, y, z); cl.scale.setScalar(s); clouds.add(cl);
      for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55], [0.3, 0.4, 0.55]] as const) { const b = mesh(BALL, lam({ color: "#ffffff" }), cl); b.scale.setScalar(r); b.position.set(cx, cy, 0); }
    }
    const burst = buildSunburst([0, 3, -9], 14);
    root.add(burst.root);
    const dart = paperDart(); root.add(dart);
    const plane = buildPlane(); root.add(plane.root);
    const sun = makeSun(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    noInkFallback(root);
    return { root, stage, clouds, burst, dart, plane, sun, kai };
  }, []);
  const { fx, composer } = useThemeFx();

  const fc = on2s(f), t = fc / 30, beat = beatAt(f);
  const cam = camKeys(KEYS[beat], f);
  const k = kick(f, T.wings, 0.04) + kick(f, T.engines, 0.04) + kick(f, T.wheels, 0.04) + kick(f, T.land + 6, 0.06);
  cam.pos = [cam.pos[0], cam.pos[1] + k, cam.pos[2]];
  applyCam(camera, cam, (beat === "hook" ? 0.05 : beat === "turn" ? -0.05 : 0) + k * 0.5);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, cam.look, [0.5, 0.85, 0.6], 8);
  W.burst.root.visible = beat === "payoff"; W.burst.rays.rotation.z = -f * 0.004;
  W.clouds.visible = beat === "hook" || beat === "payoff";
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);

  // ---- paper dart (hook): glides in, sinks "downhill", skids on the stage; shrinks away at step 1 ----
  const P = W.plane, D = W.dart;
  D.visible = f < T.s2 + 10;
  if (f < T.s2) {
    const u = clamp(f / 78), down = clamp((f - 40) / 40);
    D.position.set(lerp(-5, 1.2, u), lerp(5.6, 0.25, ss(u)) + 0.1 * Math.sin(t * 5) * (1 - down), lerp(-1, 0.6, u));
    D.rotation.set(0.08 * Math.sin(t * 4), -0.35, f > 78 ? 0 : -0.25 * ss(down) - 0.08);
    if (f > 78) { D.position.set(1.2 + 0.25 * ss((f - 78) / 10), 0.25, 0.6); D.rotation.set(0, -0.35, 0.05); }
    D.scale.setScalar(0.9);
  } else { const u = ss((f - T.s2) / 10); D.scale.setScalar(0.9 * (1 - u)); D.position.y = 0.25 + 1.4 * u; }

  // ---- the plane: parts pop in per step ----
  const takeoff = ss((f - (T.paper + 2)) / 60);
  const yaw = beat === "turn" ? 0.5 : -0.55;
  P.root.visible = f >= T.s2;
  const hover = beat === "payoff" ? (f < T.land ? lerp(HOVER, 0.88, ss((f - T.wheels - 4) / 14)) : 0.88 + 0.06 * Math.max(0, Math.sin(clamp((f - T.land) / 8) * Math.PI))) : HOVER + 0.08 * Math.sin(t * 1.6);
  P.root.position.set(lerp(0, 2.2, takeoff), hover + 2.4 * takeoff * takeoff, lerp(0, -1.5, takeoff));
  P.root.rotation.set(0, yaw + 0.05 * Math.sin(t * 0.8), 0.2 * takeoff);
  P.body.scale.setScalar(pop(f, T.s2 + 4, 10));
  P.wings.scale.set(1, 1, pop(f, T.wings, 10));
  P.engines.scale.setScalar(pop(f, T.engines - 2));
  P.tail.scale.setScalar(pop(f, T.s2 + 8, 10));
  P.ctrl.visible = f >= T.flaps - 2; P.ctrl.scale.setScalar(pop(f, T.flaps - 2));
  P.gear.visible = f >= T.wheels - 2;
  for (const g of P.legs) g.rotation.z = lerp(-1.5, 0, ss((f - T.wheels) / 10));
  const spin = f >= T.engines ? (f - T.engines) * lerp(0.15, 0.9, clamp((f - T.engines) / 20)) : 0;
  for (const fan of P.fans) fan.rotation.x = spin;
  // control surfaces: roll (ailerons opposite), climb (elevator up + nose up), turn (rudder + yaw)
  const w = (at: number) => clamp((f - at) / 6) * (1 - clamp((f - at - 16) / 8));
  const aR = w(T.roll), aC = w(T.climb), aT = w(T.turn);
  P.ail[0].rotation.z = 0.45 * aR; P.ail[1].rotation.z = -0.45 * aR; P.elev.rotation.z = 0.5 * aC; P.rud.rotation.y = 0.5 * aT;
  if (beat === "turn") P.root.rotation.set(0.35 * aR, yaw + 0.3 * aT, 0.22 * aC);

  // ---- Kai: points at each new part, cheers at the end ----
  const cheer = (f >= T.lift - 2 && f < T.lift + 16) || (f >= T.thrust - 2 && f < T.thrust + 16) || f >= T.paper;
  const shrugH = beat === "hook" && f >= 52;
  W.kai.root.visible = true; W.kai.root.position.set(...KAI_P);
  W.kai.root.rotation.set(0, yawTo(KAI_P, cam.pos) + (cheer ? 0 : 0.75), 0);
  const pose: Pose = cheer ? GESTURES.cheer : shrugH ? GESTURES.shrug : beat === "hook" ? GESTURES.point : f % 120 < 70 ? GESTURES.point : GESTURES.think;
  W.kai.pose(mix(idle(t, 2), pose, { wind: t * 6 }, { expr: cheer ? "victory" : shrugH ? "nervous" : "grin", blink: blinkAt(fc, 2) }));

  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

/** 2D physics arrows (screen space): air pushed down + LIFT up; THRUST out the back */
const Arrow: React.FC<{ x: number; y: number; len: number; rot: number; color: string; t: number; w?: number }> = ({ x, y, len, rot, color, t, w = 34 }) => {
  const L = len * easeOutBack(t);
  if (L <= 1) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(${x},${y}) rotate(${rot})`}>
        <rect x={0} y={-w / 2} width={Math.max(0, L - w * 1.4)} height={w} fill={color} stroke={C.ink} strokeWidth={6} />
        <polygon points={`${L - w * 1.6},${-w * 1.2} ${L},0 ${L - w * 1.6},${w * 1.2}`} fill={color} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      </g>
    </svg>
  );
};

const StepTag: React.FC<{ f: number; at: number; n: number }> = ({ f, at, n }) =>
  f >= at && f < at + 40 ? <Card x={540} y={240} text={`STEP ${n}`} size={96} bg={C.yellow} rot={-4} t={(f - at) / 7} /> : null;

export const PaperPlane: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const f3 = f3dOf(f), beat = beatAt(f3);
  const frozen = f >= FREEZE && f < FREEZE + FREEZE_LEN;
  const audio = (getInputProps() as { audio?: string }).audio;
  const showCaps = !(f >= FREEZE) && !(f >= T.s4 - 8 && f < T.s4 + 6);
  const tag = (at: number) => (f - at) / 7;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <div style={{ position: "absolute", inset: 0, filter: frozen ? "grayscale(0.85) contrast(1.1)" : undefined }}>
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.1, far: 2000 }}>
          <Inner f={f3} />
        </ThreeCanvas>
      </div>
      {f >= 52 && f < T.s2 - 8 && <Card x={700} y={420} text={"ONLY\nDOWNHILL ↘"} size={88} rot={5} t={tag(52)} />}
      <StepTag f={f} at={T.s2 + 2} n={1} />
      <StepTag f={f} at={T.s3 + 2} n={2} />
      <StepTag f={f} at={T.s4 + 10} n={3} />
      <StepTag f={f} at={T.s5 + 8} n={4} />
      {/* step 1: air pushed down (blue), then LIFT (red) */}
      {beat === "context" && f >= T.push && [380, 540, 700].map((x, i) => <Arrow key={i} x={x} y={1010} len={190} rot={90} color={C.blue} t={(f - T.push - i * 3) / 8} w={28} />)}
      {beat === "context" && f >= T.up - 4 && <Arrow x={560} y={640} len={300} rot={-90} color={C.red} t={(f - T.up + 4) / 8} w={44} />}
      <SfxPop f={f} text="LIFT!" at={T.lift} len={19} x={800} y={430} w={520} rot={6} />
      {/* step 2: THRUST */}
      {beat === "conflict" && f >= T.thrust - 6 && <Arrow x={330} y={1060} len={260} rot={200} color={C.yellow} t={(f - T.thrust + 6) / 8} w={40} />}
      <SfxPop f={f} text="THRUST!" at={T.thrust} len={18} x={700} y={520} w={600} rot={-5} />
      {/* step 3: the three control surfaces */}
      {beat === "turn" && f >= T.roll - 2 && <Card x={300} y={430} text={"AILERONS\n= ROLL"} size={66} bg={C.yellow} rot={-5} t={tag(T.roll - 2)} />}
      {beat === "turn" && f >= T.climb - 2 && <Card x={760} y={560} text={"ELEVATOR\n= CLIMB"} size={66} bg={C.paper} rot={4} t={tag(T.climb - 2)} />}
      {beat === "turn" && f >= T.turn - 4 && <Card x={360} y={1010} text={"RUDDER\n= TURN"} size={66} bg={C.red} color={C.paper} rot={-3} t={tag(T.turn - 4)} />}
      {/* step 4 */}
      <SfxPop f={f} text="TOUCHDOWN!" at={T.land + 4} len={18} x={560} y={500} w={700} rot={-4} />
      {beat === "payoff" && f >= T.paper && <Card x={540} y={420} text={"PAPER ➜ PLANE!"} size={100} bg={C.paper} rot={-3} t={tag(T.paper)} />}
      <Inky f={f} x={beat === "turn" ? 900 : 880} y={1850} size={beat === "payoff" ? 300 : 250} mood={beat === "hook" && f >= 52 ? "worried" : f >= T.paper || beat === "context" ? "happy" : "wow"}
        stretch={f >= T.paper ? 0.15 * Math.abs(Math.sin(on2s(f) * 0.4)) : undefined} />
      <Captions f={f} groups={CAPTIONS} hidden={!showCaps} y={1290} />
      <SfxSmash f={f} text="UPGRADE!" at={T.s2} />
      <InkySplash f={f} at={T.s4} />
      <SfxSmash f={f} text="WHEELS!" at={T.s5} />
      {frozen && <YellowCaption text="Now THAT flies." t={(f - FREEZE - 3) / 9} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

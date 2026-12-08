// "Water Bears on the Moon" (Beresheet 2019 + the 2021 tardigrade gun test), Theme C, ~18 s.
// HOOK red space (lander crashes on the Moon, Kai: "tiny animals on board?!") -SFX "WAIT?!"-> CONTEXT paper panels
// (a tardigrade waves / "WATER BEAR" + "SURVIVES SPACE" cards / Inky) -panel break-> CONFLICT night lab (scientist
// loads the gas gun, BANG!, water bear thumps the sand) -Inky splash-> TURN blue (speed-line close-up: the water bear
// flies and cheers, "900 m/s!") -SFX "VERDICT?"-> PAYOFF yellow sunburst on the Moon (crashed lander, Kai shrugs,
// "SPLAT!") -> freeze + "Yep. That really happened.".
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig, Pose, ToyOutfit } from "../../toys/rig";
import { idle, blinkAt, mix, GESTURES } from "../../toys/pose";
import { buildSpace, buildLab, starTexture, THEME_C } from "../hubble/sets";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { buildMoonSphere, moonFloorMat, buildLander, buildTardigrade, buildGun } from "../../theme/props";
import { Captions, Inky, SpeedLines, YellowCaption, PANELS, clipOf, HalftoneDefs } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, lv, yawTo, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, shardXf, Card } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

const FREEZE = T.total, FREEZE_LEN = 45, UNFREEZE = 10;
export const MOONBEARS_FRAMES = T.total + FREEZE_LEN + UNFREEZE;
const BREAK = 14;
const HIT = T.fired + 20;               // water bear thumps the sand
const f3dOf = (f: number) => (f < FREEZE ? f : f < FREEZE + FREEZE_LEN ? FREEZE : f - FREEZE_LEN);
const beatAt = (f: number): Beat => (f < T.s2 ? "hook" : f < T.s3 ? "context" : f < T.s4 ? "conflict" : f < T.s5 ? "turn" : "payoff");

// hook: the Moon (r 12) below; crash site on its upper surface
const MOON_C: V3 = [0, -14, -10], MOON_R = 12;
const site = (() => { const d = new THREE.Vector3(0.2, 1, 0.15).normalize().multiplyScalar(MOON_R); return [MOON_C[0] + d.x, MOON_C[1] + d.y, MOON_C[2] + d.z] as V3; })();
const L_A: V3 = [-11, 9, -16];
const KAI_SPACE: V3 = [3.2, 0.6, 3.2];
// lab
const GUN_Z = 0.7, GS = 0.6, gl = (x: number, y: number): V3 => [-0.3 + GS * x, GS * y, GUN_Z];
const BREECH = gl(-2.1, 1.75), MUZZLE = gl(2.5, 1.3), SAND = gl(3.72, 1.3);
const SCI_P: V3 = [-2.5, 0, -0.7], KAI_LAB: V3 = [0.9, 0, -1.2];

const KEYS: Record<Beat, Key[]> = {
  hook: [{ f: 0, pos: [6, 4, 10], look: [-6, 4, -12], fov: 50 }, { f: T.moon, pos: [7, 2.6, 9.5], look: [site[0], site[1] + 1, site[2]], fov: 46 },
    { f: T.s2 - 1, pos: [7.4, 2.2, 8.8], look: [2.2, 0.4, 0.8], fov: 44 }],
  context: [{ f: T.s2, pos: [2.6, 0.9, 5.4], look: [0, -0.35, 0], fov: 40 }, { f: T.s3 - 1, pos: [2.3, 0.85, 4.8], look: [0, -0.35, 0], fov: 40 }],
  conflict: [{ f: T.s3, pos: [-5.4, 2.5, 4.6], look: [-0.4, 0.9, -0.2], fov: 48 }, { f: T.fired, pos: [-4.8, 2.3, 4.0], look: [0.2, 0.9, 0.0], fov: 48 },
    { f: T.s4, pos: [-1.6, 1.9, 3.2], look: [2.0, 0.8, 0.5], fov: 42 }],
  turn: [{ f: T.s4, pos: [2.3, 0.8, 4.6], look: [0, 0.35, 0], fov: 40 }, { f: T.s5 - 1, pos: [2.0, 0.75, 4.0], look: [0, 0.35, 0], fov: 40 }],
  payoff: [{ f: T.s5, pos: [0.6, 2.6, 7.0], look: [0, 1.0, -1.5], fov: 46 }, { f: T.splat, pos: [0.4, 2.2, 5.6], look: [0, 0.9, -1.2], fov: 46 },
    { f: MOONBEARS_FRAMES, pos: [0.35, 2.1, 5.3], look: [0, 0.9, -1.2], fov: 46 }],
};

const SCIENTIST: ToyOutfit = cast({ jacket: C.paper, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067" });

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const space = buildSpace(THEME_C), lab = buildLab(THEME_C);
    space.hubble.visible = false; space.glasses.visible = false;
    lab.mirror.visible = false; lab.buffer.visible = false; if (lab.lens.parent) lab.lens.parent.visible = false;
    lab.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && Math.abs(o.position.x + 0.2 + 0) < 0.5 && o.position.z > -1.7 && o.position.z < -0.7 && o.scale.x < 0.1) o.visible = false;
      if ((o as THREE.Mesh).isMesh && Math.abs(o.scale.x - 0.16) < 0.01 && Math.abs(o.scale.y - 2.3) < 0.01) o.visible = false; }); // tripod + mirror-stand legs
    const moon = buildMoonSphere(MOON_R); moon.position.set(...MOON_C); space.root.add(moon);
    const lander = buildLander(); space.root.add(lander);
    const skyRed = starTexture(C.red, "#c42234", true), skyBlue = starTexture(C.blue, "#245a9a", true);
    const gun = buildGun(); gun.root.position.set(-0.3, 0, GUN_Z); gun.root.scale.setScalar(GS); lab.root.add(gun.root);
    // payoff: moon floor + sunburst + wreck
    const pay = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 24), moonFloorMat()); floor.position.y = -0.1; floor.receiveShadow = true; pay.add(floor);
    const wreck = buildLander(); wreck.position.set(-0.2, 0.25, -2.3); wreck.rotation.set(0.35, 0.6, -0.5); pay.add(wreck);
    const burst = buildSunburst([0, 1.9, -5.4], 10);
    root.add(space.root, lab.root, pay, burst.root);
    const bear = buildTardigrade(); root.add(bear.root);
    const sun = makeSun(root);
    const rig = (o: ToyOutfit) => { const r = new ToyRig(o); root.add(r.root); return r; };
    const c = { kai: rig(KAI), sci: rig(SCIENTIST) };
    noInkFallback(root);
    return { root, space, lab, gun, lander, pay, burst, bear, skyRed, skyBlue, sun, c };
  }, []);
  const { fx, composer } = useThemeFx();

  const fc = on2s(f), t = fc / 30;
  const beat = beatAt(f);
  const set = beat === "conflict" ? "lab" : beat === "payoff" ? "moon" : "space";
  const cam = camKeys(KEYS[beat], f);
  const k = kick(f, T.moon, 0.08) + kick(f, T.fired, 0.06) + kick(f, HIT, 0.04) + kick(f, T.splat, 0.05);
  cam.pos = [cam.pos[0], cam.pos[1] + k, cam.pos[2]];
  const roll = (beat === "hook" ? 0.05 : beat === "turn" ? -0.08 : 0) + k * 0.5;
  applyCam(camera, cam, roll, beat === "context" ? 540 : beat === "turn" ? 150 : 0);
  camera.layers.enable(NOINK);

  const S = W.space, B = W.lab, Cs = W.c, Bear = W.bear;
  S.root.visible = set === "space"; B.root.visible = set === "lab"; W.pay.visible = set === "moon"; W.burst.root.visible = beat === "payoff";
  S.earth.visible = beat !== "hook";
  const skyMat = S.sky.material as THREE.MeshBasicMaterial;
  const wantSky = beat === "hook" ? W.skyRed : W.skyBlue;
  if (skyMat.map !== wantSky) { skyMat.map = wantSky; skyMat.needsUpdate = true; }
  applyBeatTone(scene, beat);
  aimSun(W.sun, cam.look, set === "space" ? [0.6, 0.55, 0.55] : set === "lab" ? [0.4, 0.85, 0.5] : [-0.45, 0.8, 0.55], set === "space" ? 10 : 7);
  W.burst.rays.rotation.z = -f * 0.004;
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  S.earth.rotation.y = 0.8 + t * 0.01;

  // ---- lander (hook): falls toward the Moon, crashes on "moon", tips over ----
  W.lander.visible = beat === "hook";
  if (beat === "hook") {
    const u = clamp((f - 6) / (T.moon - 6)), crashed = f >= T.moon;
    const p = crashed ? site : lv(L_A, site, u * u);
    W.lander.position.set(...p); W.lander.scale.setScalar(0.9);
    const n = new THREE.Vector3(site[0] - MOON_C[0], site[1] - MOON_C[1], site[2] - MOON_C[2]).normalize();
    W.lander.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    W.lander.rotateZ(crashed ? 0.9 * ss((f - T.moon) / 6) : 0.5 + 0.2 * Math.sin(t * 6)); W.lander.rotateX(crashed ? 0.3 : 0);
  }
  // ---- gun: flash on fire, target shudders on hit ----
  W.gun.flash.visible = f >= T.fired && f < T.fired + 4; W.gun.flash.scale.setScalar(1 + 0.5 * ((f - T.fired) % 2));
  const shud = f >= HIT ? Math.max(0, 1 - (f - HIT) / 10) : 0; W.gun.target.position.x = 4.4 + 0.12 * shud * Math.sin((f - HIT) * 2);

  // ---- water bear ----
  Bear.root.visible = false; Bear.root.rotation.set(0, 0, 0); Bear.body.scale.set(1, 1, 1);
  const legWave = (amp: number, sp: number) => Bear.legs.forEach((l, i) => { l.rotation.x = amp * Math.sin(t * sp + i * 1.3); });
  if (beat === "context") { // waving hello in blue space, then "survive the vacuum of space": proud grin
    Bear.root.visible = true; Bear.root.position.set(0, -0.2 + 0.06 * Math.sin(t * 2), 0); Bear.root.scale.setScalar(0.9);
    Bear.root.rotation.set(0.15, 0.55 + 0.1 * Math.sin(t), 0.05 * Math.sin(t * 1.3)); legWave(0.5, 7);
    Bear.setFace(f >= T.vac ? "victory" : "grin", blinkAt(fc, 8));
  }
  if (beat === "conflict") { // sits in the breech, gets fired at the sand
    Bear.root.visible = true; Bear.root.scale.setScalar(0.2);
    if (f < T.fired) { Bear.root.position.set(BREECH[0], BREECH[1] + 0.25, BREECH[2]); Bear.root.rotation.set(0, Math.PI / 2 - 0.4, 0); legWave(0.4, 8); Bear.setFace(f > T.fired - 40 ? "nervous" : "smile", blinkAt(fc, 9)); }
    else if (f < HIT) { const u = (f - T.fired) / (HIT - T.fired); Bear.root.position.set(...lv(MUZZLE, SAND, u)); Bear.root.position.x = lerp(BREECH[0], SAND[0], u); Bear.root.rotation.set(0, Math.PI / 2, 0); Bear.body.scale.set(1, 0.85, 1.35); Bear.setFace("panic", 0); }
    else { Bear.root.position.set(SAND[0] - 0.12, SAND[1] - 0.1, SAND[2]); Bear.root.rotation.set(0, Math.PI / 2, 0.3); Bear.body.scale.set(1, 1.1, 0.7 + 0.3 * ss((f - HIT) / 8)); Bear.setFace(f > HIT + 10 ? "dazed" : "shock", 0); }
  }
  if (beat === "turn") { // speed-line close-up: flying, then cheering on "900"
    const win = f >= T.nine - 4;
    Bear.root.visible = true; Bear.root.position.set(0, 0.05 * Math.sin(t * 9), 0); Bear.root.scale.setScalar(0.7);
    Bear.root.rotation.set(0.1, 0.7, -0.08 + 0.05 * Math.sin(t * 12)); legWave(win ? 1.0 : 0.3, win ? 14 : 20); Bear.body.scale.set(1, 0.95, 1.1);
    Bear.setFace(win ? "victory" : "focused", 0);
  }
  if (beat === "payoff") { // a flattened water bear by the wreck: splat
    const flat = ss((f - T.splat) / 5);
    Bear.root.visible = true; Bear.root.position.set(1.2, 0, -0.8); Bear.root.scale.setScalar(0.32); Bear.root.rotation.set(0, -0.5, 0);
    Bear.body.scale.set(1 + 0.6 * flat, 1 - 0.75 * flat, 1 + 0.4 * flat); Bear.setFace(flat > 0.5 ? "dazed" : "nervous", blinkAt(fc, 3));
  }

  // ---- cast ----
  for (const r of Object.values(Cs)) { r.root.visible = false; r.root.scale.setScalar(1); }
  const place = (r: ToyRig, p: V3, yaw: number, pose: Pose) => { r.root.visible = true; r.root.position.set(...p); r.root.rotation.set(0, yaw, 0); r.pose(pose); };
  const wind = { wind: t * 6 };
  if (beat === "hook") {
    const shock = f >= T.tiny - 4, bob = 0.1 * Math.sin(t * 1.4);
    place(Cs.kai, [KAI_SPACE[0], KAI_SPACE[1] + bob, KAI_SPACE[2]], yawTo(KAI_SPACE, cam.pos) - (shock ? 0.2 : 0.9),
      mix({ legL: 0.35, legR: -0.25, lean: 0.15 }, shock ? GESTURES.shrug : GESTURES.point, wind, { expr: shock ? "panic" : f >= T.moon ? "shock" : "grin", blink: blinkAt(fc, 11) }));
  }
  if (beat === "conflict") {
    const fired = f >= T.fired;
    place(Cs.sci, SCI_P, yawTo(SCI_P, fired ? [3, 0, 1] : [-2.4, 0, 0.7]), mix(idle(t, 1), fired ? GESTURES.cheer : GESTURES.point, { expr: fired ? "grin" : "focused", blink: blinkAt(fc, 1) }));
    place(Cs.kai, KAI_LAB, yawTo(KAI_LAB, fired ? [3.7, 0, 0.7] : [0.5, 0, 7]), mix(idle(t, 3), fired ? { armL: [0.6, 0.5, 2.3], armR: [0.6, 0.5, 2.3] } : GESTURES.think, wind,
      { expr: fired ? "panic" : "focused", blink: blinkAt(fc, 3) }));
  }
  if (beat === "payoff") {
    const p: V3 = [-1.3, 0, -0.4], shrug = f >= T.likely - 4;
    place(Cs.kai, p, yawTo(p, [0.6, 0, 6]), mix(idle(t, 6), shrug ? GESTURES.shrug : GESTURES.point, wind, { expr: f >= T.splat ? "nervous" : shrug ? "focused" : "grin", blink: blinkAt(fc, 6) }));
  }
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

/** context panels 2 (paper: name + super-power cards) and 3 (yellow: Inky "wow" + "?") */
const ContextPanels: React.FC<{ f: number; xf: (i: number) => string }> = ({ f, xf }) => (
  <>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[1]), transform: xf(1), background: C.paper }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htP" color={C.blue} size={22} r={3} /><rect width={1080} height={1920} fill="url(#htP)" opacity={0.18} /></svg>
      <Card x={360} y={930} text={"TARDIGRADE\n= WATER BEAR"} size={84} rot={-5} t={(f - T.s2 - 2) / 8} />
      {f >= T.vac - 6 && <Card x={720} y={1130} text={"SURVIVES\nSPACE ✓"} size={96} bg={C.blue} color={C.paper} rot={6} t={(f - (T.vac - 6)) / 8} />}
    </div>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[2]), transform: xf(2), background: C.yellow }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htY" color={C.ray} size={24} r={7} /><rect width={1080} height={1920} fill="url(#htY)" /></svg>
      <Inky f={f} x={380} y={1840} size={380} mood="wow" />
      <div style={{ position: "absolute", left: 660, top: 1330, fontFamily: "Bangers, Impact, sans-serif", fontSize: 380, lineHeight: 1, color: C.ink,
        transform: `rotate(${10 + 4 * Math.sin(on2s(f) * 0.3)}deg)`, WebkitTextStroke: `6px ${C.paper}` }}>!</div>
    </div>
  </>
);

export const MoonBears: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const f3 = f3dOf(f), beat = beatAt(f3);
  const frozen = f >= FREEZE && f < FREEZE + FREEZE_LEN;
  const audio = (getInputProps() as { audio?: string }).audio;
  const brk = clamp((f - (T.s3 - BREAK)) / BREAK);
  const xf = (i: number) => shardXf(brk, i);
  let wrap: React.CSSProperties = { position: "absolute", inset: 0 };
  if (beat === "context") wrap = { ...wrap, clipPath: clipOf(PANELS[0]), transform: xf(0), transformOrigin: "540px 380px" };
  else if (beat === "conflict" && f3 < T.s3 + 9) wrap = { ...wrap, clipPath: `circle(${lerp(0, 1250, ss((f3 - T.s3) / 9))}px at 540px 900px)` };
  if (frozen) wrap = { ...wrap, filter: "grayscale(0.85) contrast(1.1)" };
  const showCaps = !(f >= FREEZE) && !(f >= T.s4 - 8 && f < T.s4 + 6);
  return (
    <AbsoluteFill style={{ background: beat === "context" ? C.ink : beat === "conflict" && f3 < T.s3 + 9 ? C.night : BEAT_BG[beat] }}>
      {beat === "conflict" && f3 < T.s3 + 9 && <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htN" color={C.blue} size={26} r={7} /><rect width={1080} height={1920} fill="url(#htN)" /></svg>}
      <div style={wrap}>
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.1, far: 2000 }}>
          <Inner f={f3} />
        </ThreeCanvas>
      </div>
      {beat === "context" && <ContextPanels f={f} xf={xf} />}
      {beat === "turn" && <SpeedLines f={f} cy={1920 * 0.42} hole={430} />}
      <SfxPop f={f} text="CRASH!" at={T.moon} len={22} x={420} y={560} w={600} />
      <SfxPop f={f} text="BANG!" at={T.fired} len={14} x={700} y={520} w={560} rot={8} />
      <SfxPop f={f} text="THWUMP!" at={HIT} len={16} x={760} y={760} w={560} rot={-6} />
      {beat === "turn" && f >= T.nine - 4 && <Card x={540} y={420} text={"900 m/s\nSURVIVED!"} size={110} bg={C.yellow} rot={-4} t={(f - T.nine + 4) / 8} />}
      <SfxPop f={f} text="SPLAT!" at={T.splat} len={26} x={680} y={640} w={620} rot={6} />
      {beat === "payoff" && <Inky f={f} x={880} y={1840} size={280} mood={f >= T.splat ? "worried" : "happy"} stretch={f >= T.splat ? -0.3 * clamp((f - T.splat) / 4) : undefined} />}
      <Captions f={f} groups={CAPTIONS} hidden={!showCaps} y={beat === "context" ? 1440 : 1290} />
      <SfxSmash f={f} text="WAIT?!" at={T.s2} />
      <InkySplash f={f} at={T.s4} />
      <SfxSmash f={f} text="VERDICT?" at={T.s5} />
      {frozen && <YellowCaption text="Yep. That really happened." t={(f - FREEZE - 3) / 9} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

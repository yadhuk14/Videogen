// "She Got Hit by Space" (Sylacauga meteorite, 1954), Theme C, ~18 s.
// HOOK red space (Kai watches a meteor streak at Earth) -SFX "WAIT?!"-> CONTEXT paper panels (Ann naps on the couch /
// "1954 · ALABAMA" + "8 LB" / Inky) -panel break-> CONFLICT night living room (rock bonks the radio, hits her thigh,
// speed-line close-up) -Inky splash-> TURN blue space (Kai + "ONLY 1 PERSON EVER") -SFX "TWIST!"-> PAYOFF yellow
// sunburst (rock on pedestal, landlady "MINE!", "$500!", Ann shrugs) -> freeze + "Yep. That really happened.".
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig, Pose, ToyOutfit } from "../../toys/rig";
import { idle, blinkAt, mix, GESTURES } from "../../toys/pose";
import { buildSpace, buildMuseum, starTexture, THEME_C } from "../hubble/sets";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { buildRoom, buildMeteor } from "../../theme/props";
import { Captions, Inky, SpeedLines, YellowCaption, Bubble, PANELS, clipOf, HalftoneDefs } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, lv, yawTo, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, shardXf, Card } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

const FREEZE = T.total, FREEZE_LEN = 45, UNFREEZE = 10;
export const METEOR_FRAMES = T.total + FREEZE_LEN + UNFREEZE;
const BREAK = 14;
const CLOSE = 99999; // no close-up: the Inky splash follows the hit too closely
const f3dOf = (f: number) => (f < FREEZE ? f : f < FREEZE + FREEZE_LEN ? FREEZE : f - FREEZE_LEN);
const beatAt = (f: number): Beat => (f < T.s2 ? "hook" : f < T.s3 ? "context" : f < T.s4 ? "conflict" : f < T.s5 ? "turn" : "payoff");
type Shot = Beat | "close";
const shotAt = (f: number): Shot => { const b = beatAt(f); return b === "conflict" && f >= CLOSE ? "close" : b; };

// world anchors
const KAI_SPACE: V3 = [3.0, 1.0, 3.0];
const ANN_FEET: V3 = [1.25, 0.98, -3.12];          // lying on the couch, head toward -x
const THIGH: V3 = [0.55, 1.2, -3.0];
const HOLE: V3 = [0.4, 5.2, -1.6];
const RADIO_TOP: V3 = [2.5, 1.45, -3.55];
const PED: V3 = [0, 1.32, -2.4];

const KEYS: Record<Shot, Key[]> = {
  hook: [{ f: 0, pos: [10, 3.2, 13], look: [-2, 2.5, -6], fov: 52 }, { f: T.s2 - 1, pos: [7.2, 2.4, 9.2], look: [1.2, 1.4, -1], fov: 46 }],
  context: [{ f: T.s2, pos: [0.7, 2.5, 3.2], look: [0.4, 1.7, -2.8], fov: 58 }, { f: T.s3 - 1, pos: [0.6, 2.6, 2.7], look: [0.4, 1.9, -2.8], fov: 56 }],
  conflict: [{ f: T.s3, pos: [2.6, 2.6, 2.6], look: [1.4, 1.5, -3.0], fov: 52 }, { f: T.radio + 6, pos: [2.0, 2.4, 2.0], look: [1.2, 1.4, -3.1], fov: 50 },
    { f: T.s4, pos: [0.9, 2.0, 0.9], look: [0.3, 1.25, -3.0], fov: 46 }],
  close: [{ f: CLOSE, pos: [-0.75, 1.55, -1.75], look: [-0.75, 1.2, -3.1], fov: 34 }, { f: T.s4, pos: [-0.75, 1.5, -1.95], look: [-0.75, 1.2, -3.1], fov: 34 }],
  turn: [{ f: T.s4, pos: [8.5, 2.8, 9.5], look: [2.2, 0.6, 1.2], fov: 42 }, { f: T.s5 - 1, pos: [7.2, 2.2, 8.0], look: [2.6, 0.8, 1.8], fov: 40 }],
  payoff: [{ f: T.s5, pos: [0.3, 2.3, 5.2], look: [0, 1.3, -1.8], fov: 46 }, { f: T.cash, pos: [0.2, 2.1, 4.5], look: [0, 1.3, -1.8], fov: 46 },
    { f: METEOR_FRAMES, pos: [0.1, 2.0, 4.2], look: [0, 1.3, -1.8], fov: 46 }],
};

const ANN: ToyOutfit = cast({ jacket: C.yellow, pants: C.blue, boots: C.ink, dress: C.blue, hat: "hair", hair: "#5a3a22", skin: C.skin });
const LANDLADY: ToyOutfit = cast({ jacket: C.paper, pants: C.paper, boots: C.ink, dress: C.red, hat: "hair", hair: "#cfcfd6", skin: "#e8bc96" });

// meteor path in the hook (space): far top-left -> toward Earth's limb
const M_A: V3 = [-20, 13, -22], M_B: V3 = [9, -6, -2];

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const space = buildSpace(THEME_C), room = buildRoom(), museum = buildMuseum(THEME_C), meteor = buildMeteor();
    space.hubble.visible = false; space.glasses.visible = false;
    const skyRed = starTexture(C.red, "#c42234", true), skyBlue = starTexture(C.blue, "#245a9a", true);
    const burst = buildSunburst([0, 1.9, -4.4], 9);
    museum.specs.visible = false;
    root.add(space.root, room.root, museum.root, burst.root, meteor.root);
    const sun = makeSun(root);
    const rig = (o: ToyOutfit) => { const r = new ToyRig(o); root.add(r.root); return r; };
    const c = { kai: rig(KAI), ann: rig(ANN), lady: rig(LANDLADY) };
    noInkFallback(root);
    return { root, space, room, museum, meteor, burst, skyRed, skyBlue, sun, c };
  }, []);
  const { fx, composer } = useThemeFx();

  const fc = on2s(f), t = fc / 30;
  const shot = shotAt(f), beat = beatAt(f);
  const set = beat === "context" || beat === "conflict" ? "room" : beat === "payoff" ? "museum" : "space";
  const cam = camKeys(KEYS[shot], f);
  const k = kick(f, T.radio, 0.05) + kick(f, T.thigh, 0.06) + kick(f, T.roof, 0.04);
  cam.pos = [cam.pos[0], cam.pos[1] + k, cam.pos[2]];
  const roll = (beat === "hook" ? 0.05 : beat === "turn" ? -0.06 : shot === "close" ? -0.07 : 0) + k * 0.5;
  applyCam(camera, cam, roll, beat === "context" ? 540 : shot === "close" ? 150 : 0);
  camera.layers.enable(NOINK);

  const S = W.space, Rm = W.room, M = W.museum, Cs = W.c, Mt = W.meteor;
  S.root.visible = set === "space"; Rm.root.visible = set === "room"; M.root.visible = set === "museum"; W.burst.root.visible = beat === "payoff";
  for (const w of M.walls) w.visible = false;
  M.floor.material = W.burst.floorMat;
  const skyMat = S.sky.material as THREE.MeshBasicMaterial;
  const wantSky = beat === "hook" ? W.skyRed : W.skyBlue;
  if (skyMat.map !== wantSky) { skyMat.map = wantSky; skyMat.needsUpdate = true; }
  applyBeatTone(scene, beat);
  aimSun(W.sun, cam.look, set === "space" ? [0.6, 0.55, 0.55] : set === "room" ? [0.45, 0.85, 0.5] : [-0.45, 0.8, 0.55], set === "space" ? 9 : 7);
  W.burst.rays.rotation.z = -f * 0.004;
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  S.earth.rotation.y = 0.8 + t * 0.01;

  // ---- meteor ----
  Mt.root.visible = false; Mt.trail.visible = true;
  const orient = (from: V3, to: V3) => { const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize(); Mt.root.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), d); };
  if (beat === "hook") {
    const u = clamp((f - 8) / (T.s2 - 14));
    Mt.root.visible = u > 0 && u < 1; Mt.root.position.set(...lv(M_A, M_B, u)); orient(M_A, M_B); Mt.root.scale.setScalar(2.0);
    Mt.rock.rotation.set(t * 3, t * 2, 0);
  } else if (set === "room") {
    // roof -> radio (bonk) -> thigh -> rest on the couch
    let p: V3, from: V3 = HOLE, to: V3 = RADIO_TOP, trail = 0;
    if (f < T.roof) { p = [HOLE[0], HOLE[1] + 6, HOLE[2]]; }
    else if (f < T.radio) { const u = (f - T.roof) / (T.radio - T.roof); p = lv(HOLE, RADIO_TOP, u * u); trail = 1; }
    else if (f < T.thigh) { const u = (f - T.radio) / (T.thigh - T.radio); p = lv(RADIO_TOP, THIGH, u); p[1] += 1.3 * Math.sin(u * Math.PI); from = RADIO_TOP; to = THIGH; trail = 0.4; }
    else { const u = ss((f - T.thigh) / 10); p = lv(THIGH, [0.75, 1.05, -2.75], u); trail = 0; }
    Mt.root.visible = f >= T.roof - 2; Mt.root.position.set(...p); orient(from, to); Mt.root.scale.setScalar(0.2);
    Mt.trail.visible = trail > 0; Mt.trail.scale.setScalar(Math.max(0.01, trail));
    Mt.rock.rotation.set(t * 6, t * 4, 0);
  } else if (beat === "payoff") {
    Mt.root.visible = true; Mt.trail.visible = false; Mt.root.quaternion.identity(); Mt.root.position.set(...PED); Mt.root.scale.setScalar(0.28);
    Mt.rock.rotation.set(0.3, t * 0.6, 0.1);
  }
  // ceiling: solid until the roof hit, then the holed one
  Rm.solid.visible = f < T.roof; Rm.ceiling.visible = f >= T.roof;
  const bonk = f >= T.radio ? Math.max(0, 1 - (f - T.radio) / 10) : 0;
  Rm.radio.rotation.z = 0.08 * bonk * Math.sin((f - T.radio) * 1.8); Rm.radio.position.y = 0.06 * bonk;

  // ---- cast ----
  for (const r of Object.values(Cs)) { r.root.visible = false; r.root.scale.setScalar(1); r.root.rotation.set(0, 0, 0); }
  const place = (r: ToyRig, p: V3, yaw: number, pose: Pose) => { r.root.visible = true; r.root.position.set(...p); r.root.rotation.set(0, yaw, 0); r.pose(pose); };
  const wind = { wind: t * 6 };
  if (beat === "hook" || beat === "turn") {
    const bob = 0.1 * Math.sin(t * 1.4), shock = beat === "hook" && f >= T.s2 - 30;
    const pose = beat === "hook" ? (shock ? { ...GESTURES.shrug } : GESTURES.point) : f >= T.only ? GESTURES.cheer : GESTURES.point;
    place(Cs.kai, [KAI_SPACE[0], KAI_SPACE[1] + bob, KAI_SPACE[2]], yawTo(KAI_SPACE, cam.pos) - (beat === "hook" && !shock ? 0.9 : 0.3),
      mix({ legL: 0.35, legR: -0.25, lean: 0.15 }, pose, wind, { expr: shock ? "panic" : beat === "turn" && f >= T.only ? "victory" : "grin", blink: blinkAt(fc, 11) }));
  }
  if (set === "room") {
    const hit = f >= T.thigh - 1, woke = f >= T.radio + 2;
    Cs.ann.root.visible = true;
    Cs.ann.root.position.set(...ANN_FEET); Cs.ann.root.rotation.set(0, 0, Math.PI / 2 - (hit ? 0.25 * ss((f - T.thigh) / 6) : 0));
    Cs.ann.pose(mix({ legL: 0.15, legR: -0.1, armL: [0.2, 0.1, 1.9], armR: [0.1, 0.0, 0.4] }, hit ? { armL: [0.6, 1.5, 1.2], armR: [0.6, 1.5, 1.2], legL: 0.6, legR: 0.3 } : {},
      { expr: hit ? "panic" : woke ? "shock" : "smile_closed", blink: hit || woke ? blinkAt(fc, 7) : 1, headYaw: woke ? 0.3 : 0 }));
  }
  if (beat === "payoff") {
    const mine = f >= T.claimed - 4, paid = f >= T.cash;
    const pl: V3 = [-1.0, 0, -1.35], pa: V3 = [1.0, 0, -1.35];
    place(Cs.lady, pl, yawTo(pl, mine && !paid ? [0, 0, -2.4] : [0.4, 0, 3]), mix(idle(t, 4), mine && !paid ? GESTURES.point : paid ? GESTURES.cheer : {},
      { expr: paid ? "grin" : mine ? "stern" : "smile", blink: blinkAt(fc, 4) }));
    place(Cs.ann, pa, yawTo(pa, [-0.4, 0, 3]), mix(idle(t, 5), paid ? GESTURES.shrug : mine ? GESTURES.think : {},
      { expr: paid ? "nervous" : mine ? "shock" : "smile", blink: blinkAt(fc, 5) }));
  }
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

/** context panels 2 (paper: date + weight cards) and 3 (yellow: Inky worried + "ZZZ") */
const ContextPanels: React.FC<{ f: number; xf: (i: number) => string }> = ({ f, xf }) => (
  <>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[1]), transform: xf(1), background: C.paper }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htP" color={C.blue} size={22} r={3} /><rect width={1080} height={1920} fill="url(#htP)" opacity={0.18} /></svg>
      <Card x={330} y={950} text={"1954\nALABAMA"} size={92} rot={-5} t={(f - T.s2 - 2) / 8} />
      <Card x={770} y={1080} text={"8 LB\nROCK"} size={120} bg={C.red} color={C.paper} rot={6} t={(f - (T.s2 + 4)) / 8} />
    </div>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[2]), transform: xf(2), background: C.yellow }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htY" color={C.ray} size={24} r={7} /><rect width={1080} height={1920} fill="url(#htY)" /></svg>
      <Inky f={f} x={380} y={1840} size={380} mood="worried" />
      <div style={{ position: "absolute", left: 640, top: 1400, fontFamily: "Bangers, Impact, sans-serif", fontSize: 170, lineHeight: 0.9, color: C.ink,
        transform: `rotate(${-8 + 3 * Math.sin(on2s(f) * 0.3)}deg)`, WebkitTextStroke: `4px ${C.paper}` }}>Z<br />&nbsp;z<br />&nbsp;&nbsp;z</div>
    </div>
  </>
);

export const MeteorNap: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const f3 = f3dOf(f), beat = beatAt(f3), shot = shotAt(f3);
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
      {shot === "close" && <SpeedLines f={f} cy={1920 * 0.42} hole={430} />}
      <SfxPop f={f} text="CRASH!" at={T.roof} len={10} x={560} y={330} w={560} />
      <SfxPop f={f} text="BONK!" at={T.radio} len={16} x={760} y={600} w={520} rot={8} />
      {beat === "turn" && f >= T.only - 2 && <Card x={540} y={1000} text={"ONLY 1 PERSON\nEVER HIT!"} size={104} bg={C.yellow} rot={-4} t={(f - T.only + 2) / 8} />}
      {beat === "payoff" && f >= T.claimed - 4 && f < T.cash && <Bubble text="MINE!" x={300} y={520} tx={330} ty={760} t={(f - T.claimed + 4) / 8} />}
      <SfxPop f={f} text="$500!" at={T.cash} len={40} x={700} y={520} w={640} rot={6} />
      {beat === "payoff" && <Inky f={f} x={170} y={1840} size={280} mood={f >= T.cash ? "wow" : "happy"} />}
      <Captions f={f} groups={CAPTIONS} hidden={!showCaps} y={beat === "context" ? 1440 : 1290} />
      <SfxSmash f={f} text="WAIT?!" at={T.s2} />
      <InkySplash f={f} at={T.s4} />
      <SfxSmash f={f} text="TWIST!" at={T.s5} />
      {frozen && <YellowCaption text="Yep. That really happened." t={(f - FREEZE - 3) / 9} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

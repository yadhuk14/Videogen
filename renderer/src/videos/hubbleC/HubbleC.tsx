// "The Telescope That Needed Glasses", Theme C (Comic Hybrid 2.5D) remake, ~22 s.
// Colour script: HOOK red space (Kai + Hubble) -SFX smash "WAIT?!"-> CONTEXT paper panel split (scientist / blurry
// photo / Inky "?") -panel break-> CONFLICT grey-blue night lab (mirror, lens slips, speed-line close-up of Kai's
// panic) -Inky splash-> TURN blue space (Kai + astronaut fit the glasses, POW!) -SFX smash-> PAYOFF yellow sunburst
// (glasses on the pedestal, Kai victory, Inky) -> freeze + caption "Yep. That really happened.".
// 3D = toon bodies + ink pass + print finish (halftone, misregistration, paper); 2D = faces, Inky, captions, SFX.
// Characters pose on 2s, camera on 1s. Every value is a pure function of the frame.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, EffectPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback, NOINK } from "../bridge/ink";
import { GradeEffect, GRADES } from "../bridge/grade";
import { TONE } from "../bridge/shade";
import { ToyRig, Pose, ToyOutfit } from "../../toys/rig";
import { idle, blinkAt, mix, GESTURES } from "../../toys/pose";
import { buildSpace, buildLab, buildMuseum, starTexture, THEME_C } from "../hubble/sets";
import { C, BEAT_BG, BEAT_TONE, Beat, KAI, cast, on2s, useThemeFonts, FONT_DISPLAY } from "../../theme/c";
import { PrintEffect } from "../../theme/print";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky, SpeedLines, SfxBurst, YellowCaption, PANELS, clipOf, HalftoneDefs, easeOutBack } from "../../theme/overlay";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

// ---------------- timeline ----------------
const FREEZE = T.total, FREEZE_LEN = 45, UNFREEZE = 10;
export const HUBBLEC_FRAMES = T.total + FREEZE_LEN + UNFREEZE;
const BREAK = 14;                      // panel break length (ends at s3)
const CLOSE = T.lens + 8;              // speed-line close-up start
const f3dOf = (f: number) => (f < FREEZE ? f : f < FREEZE + FREEZE_LEN ? FREEZE : f - FREEZE_LEN);
const beatAt = (f: number): Beat => (f < T.s2 ? "hook" : f < T.s3 ? "context" : f < T.s4 ? "conflict" : f < T.s5 ? "turn" : "payoff");

type V3 = [number, number, number];
type Key = { f: number; pos: V3; look: V3; fov: number };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Kai positions
const KAI_SPACE: V3 = [3.3, 1.5, 2.6];
const KAI_LAB: V3 = [-1.35, 0, 0.1];
const KAI_MUSEUM: V3 = [1.45, 0, -1.2];
const KAI_HEAD = 1.45;

type Shot = "hook" | "context" | "conflict" | "close" | "turn" | "payoff";
const shotAt = (f: number): Shot => { const b = beatAt(f); return b === "conflict" && f >= CLOSE ? "close" : b; };
const KEYS: Record<Shot, Key[]> = {
  hook: [{ f: 0, pos: [15, 5.5, 19], look: [0.5, -0.5, 0], fov: 42 }, { f: T.s2 - 1, pos: [8.6, 2.6, 8.4], look: [2.6, 0.7, 1.2], fov: 38 }],
  context: [{ f: T.s2, pos: [-0.9, 2.3, 0.2], look: [-3.0, 1.5, -3.3], fov: 66 }, { f: T.s3 - 1, pos: [-1.2, 2.2, -0.2], look: [-3.0, 1.5, -3.3], fov: 62 }],
  conflict: [{ f: T.s3, pos: [3.8, 2.3, 3.4], look: [1.6, 1.9, -3.0], fov: 42 }, { f: T.wrong, pos: [2.7, 2.15, 1.5], look: [1.7, 2.05, -3.1], fov: 40 },
    { f: T.lens - 8, pos: [-0.8, 2.5, 2.4], look: [0.3, 1.8, -1.3], fov: 40 }, { f: CLOSE - 1, pos: [-0.7, 2.45, 2.2], look: [0.3, 1.8, -1.3], fov: 39 }],
  close: [{ f: CLOSE, pos: [KAI_LAB[0] + 0.35, 1.5, KAI_LAB[2] + 1.75], look: [KAI_LAB[0], KAI_HEAD, KAI_LAB[2]], fov: 34 },
    { f: T.s4 - 1, pos: [KAI_LAB[0] + 0.28, 1.48, KAI_LAB[2] + 1.45], look: [KAI_LAB[0], KAI_HEAD, KAI_LAB[2]], fov: 34 }],
  turn: [{ f: T.s4, pos: [15.5, 3.2, 3.6], look: [2.6, 0.0, -0.9], fov: 42 }, { f: T.glasses, pos: [13.2, 1.9, 2.0], look: [2.8, -0.2, -1.0], fov: 40 }, { f: T.s5 - 1, pos: [12.7, 1.8, 1.7], look: [2.8, -0.2, -1.0], fov: 39 }],
  payoff: [{ f: T.s5, pos: [0.45, 1.9, 1.5], look: [0.1, 1.5, -2.4], fov: 34 }, { f: T.s5 + 30, pos: [0.6, 1.88, 1.7], look: [0.2, 1.5, -2.4], fov: 34 },
    { f: T.museum, pos: [2.3, 1.85, 3.4], look: [0.6, 1.2, -1.8], fov: 40 }, { f: HUBBLEC_FRAMES, pos: [2.15, 1.8, 3.15], look: [0.6, 1.2, -1.8], fov: 40 }],
};
function camAt(f: number) {
  const id = shotAt(f), K = KEYS[id];
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  const a = K[i], b = K[i + 1], t = ss((f - a.f) / Math.max(1, b.f - a.f));
  return { id, pos: lv(a.pos, b.pos, t), look: lv(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
}
const kick = (f: number, at: number, amp = 0.06) => { const d = f - at; return d >= 0 && d < 7 ? amp * (1 - d / 7) * (d % 2 ? -1 : 1) : 0; };

// ---------------- cast (palette-recoloured toys, comic faces) ----------------
const SCIENTIST: ToyOutfit = cast({ jacket: C.paper, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067" });
const ENGINEER: ToyOutfit = cast({ jacket: C.red, pants: C.blue, boots: C.ink, hat: "cap", cap: C.yellow, skin: C.skin });
const ASTRO: ToyOutfit = cast({ jacket: C.paper, pants: C.paper, boots: C.blue, hat: "helmet", skin: "#e8bc96" });

const fwdV = new THREE.Vector3();

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const space = buildSpace(THEME_C), lab = buildLab(THEME_C), museum = buildMuseum(THEME_C);
    const skyRed = starTexture(C.red, "#c42234", true), skyBlue = starTexture(C.blue, "#245a9a", true);
    const burst = buildSunburst([0, 1.9, -4.4], 9);
    const woodMat = museum.floor.material;
    root.add(space.root, lab.root, museum.root, burst.root);
    const sun = new THREE.DirectionalLight("#fff3e0", 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    root.add(sun, sun.target, new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55));
    const rig = (o: ToyOutfit) => { const r = new ToyRig(o); root.add(r.root); return r; };
    const c = { kai: rig(KAI), sci: rig(SCIENTIST), eng: rig(ENGINEER), astro: rig(ASTRO) };
    noInkFallback(root);
    return { root, space, lab, museum, burst, skyRed, skyBlue, woodMat, sun, c };
  }, []);
  const fx = useMemo(() => {
    const print = new PrintEffect({ cell: 10, shift: 1.6, dots: 0.55, thresh: 0.52, grain: 0.022, paper: 0.5 });
    const grade = new GradeEffect({ ...GRADES.day, vig: [0.12, 0.42] }, 1);
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.35, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade, print, printPass: new EffectPass(camera, print),
    };
  }, [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);

  const fc = on2s(f), t = fc / 30;           // characters on 2s
  const c = camAt(f), shot = c.id, beat = beatAt(f);
  const set = beat === "context" || beat === "conflict" ? "lab" : beat === "payoff" ? "museum" : "space";
  const cam = camera as THREE.PerspectiveCamera;
  const k = kick(f, T.glasses) + kick(f, T.lens, 0.03) + kick(f, CLOSE, 0.025);
  cam.position.set(c.pos[0], c.pos[1] + k, c.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(...c.look);
  cam.rotateZ((beat === "turn" ? -0.07 : beat === "hook" ? 0.05 : shot === "close" ? -0.06 : 0) + k * 0.5);
  cam.fov = c.fov; cam.near = 0.1; cam.far = 2000;
  // context: the 3D only fills the top slanted panel -> shift the projection so the look target sits in that panel
  if (beat === "context") cam.setViewOffset(1080, 1920, 0, 540, 1080, 1920);
  else if (shot === "close") cam.setViewOffset(1080, 1920, 0, 150, 1080, 1920); // face where the speed-line hole is
  else cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cam.layers.enable(NOINK);

  // ---- sets, background, toon light per beat ----
  const S = W.space, B = W.lab, M = W.museum, Cs = W.c;
  S.root.visible = set === "space"; B.root.visible = set === "lab"; M.root.visible = set === "museum"; W.burst.root.visible = beat === "payoff";
  for (const w of M.walls) w.visible = false;              // payoff = sunburst stage, not a gallery
  M.floor.material = beat === "payoff" ? W.burst.floorMat : W.woodMat;
  const skyMat = S.sky.material as THREE.MeshBasicMaterial;
  const wantSky = beat === "hook" ? W.skyRed : W.skyBlue;
  if (skyMat.map !== wantSky) { skyMat.map = wantSky; skyMat.needsUpdate = true; }
  scene.background = new THREE.Color(BEAT_BG[beat]);
  const tn = BEAT_TONE[beat];
  TONE.uLitCol.value.set(...tn.lit); TONE.uShadeCol.value.set(...tn.shade); TONE.uShadeLift.value.set(...tn.lift);
  TONE.uLambert.value = tn.lambert; TONE.uSideK.value = 0.9; TONE.uTerm.value = tn.term; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = tn.sat;
  const tgt = new THREE.Vector3(...c.look);
  const sunDir = set === "space" ? new THREE.Vector3(0.6, 0.55, 0.55) : set === "lab" ? new THREE.Vector3(0.55, 0.8, 0.45) : new THREE.Vector3(-0.45, 0.8, 0.55);
  W.sun.position.copy(tgt).addScaledVector(sunDir.normalize(), 30); W.sun.target.position.copy(tgt); W.sun.target.updateMatrixWorld();
  const sc = W.sun.shadow.camera; const R = set === "space" ? 9 : 7; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 70; sc.updateProjectionMatrix();
  W.burst.rays.rotation.z = -f * 0.004;
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);

  // ---- props ----
  S.hubble.rotation.set(0.05 * Math.sin(t * 0.4), 0.35 + 0.02 * t, 0.06);
  S.earth.rotation.y = 0.8 + t * 0.01;
  const gIn = ss((f - (T.glasses - 36)) / 36);
  const ap = new THREE.Vector3(3.25, 0, 0).applyEuler(S.hubble.rotation);
  S.glasses.visible = beat === "turn";
  S.glasses.position.copy(ap).add(new THREE.Vector3(1.6 * (1 - gIn), 0.9 * (1 - gIn), 0).applyEuler(S.hubble.rotation));
  S.glasses.scale.setScalar(1.45); S.glasses.rotation.copy(S.hubble.rotation); S.glasses.rotateZ(0.25 * (1 - gIn));
  (B.screen.material as THREE.MeshBasicMaterial).color.setScalar(0.9 + 0.1 * Math.sin(t * 8));
  const lensOff = ss((f - T.lens) / 10);
  B.lens.position.set(0.32 * lensOff, 0.12 * lensOff, 0.55); B.lens.rotation.z = 0.6 * lensOff;
  M.specs.position.set(0, 1.56, -2.4); M.specs.scale.setScalar(0.5); M.specs.rotation.y = 0.3 + 0.15 * Math.sin(t * 0.8);

  // ---- cast ----
  for (const r of Object.values(Cs)) { r.root.visible = false; r.root.scale.setScalar(1); }
  const place = (r: ToyRig, p: V3, yaw: number, pose: Pose) => { r.root.visible = true; r.root.position.set(...p); r.root.rotation.set(0, yaw, 0); r.pose(pose); };
  const yawTo = (p: V3, q: V3) => Math.atan2(q[0] - p[0], q[2] - p[2]);
  const wind = { wind: t * 6 };
  if (beat === "hook") { // Kai floats beside Hubble, points at it, then "...needed glasses": shock
    const shock = f >= T.s2 - 26, bob = 0.1 * Math.sin(t * 1.4);
    place(Cs.kai, [KAI_SPACE[0], KAI_SPACE[1] + bob, KAI_SPACE[2]], yawTo(KAI_SPACE, c.pos) - 0.35 + 0.08 * Math.sin(t),
      mix({ legL: 0.35, legR: -0.25, lean: 0.15 }, shock ? GESTURES.shrug : GESTURES.point, wind, { expr: shock ? "panic" : "grin", blink: blinkAt(fc, 11) }));
  }
  if (beat === "context") { // scientist at the desk turns from the blurry screen: shock
    const tb = (fc - T.s2) / 30, turn = ss((tb - 0.5) / 0.3), p: V3 = [-2.9, 0, -2.75];
    place(Cs.sci, p, lerp(yawTo(p, [-3.2, 0, -3.85]), yawTo(p, c.pos), turn),
      mix(idle(t, 1), turn > 0.5 ? GESTURES.shrug : { armL: [0.8, 0.1, 1.2], armR: [0.8, 0.1, 1.2] }, { expr: turn > 0.5 ? "shock" : "focused", blink: blinkAt(fc, 1) }));
  }
  if (beat === "conflict") {
    const p: V3 = [2.6, 0, -2.25], nervous = f >= T.lens + 4, polish = Math.sin(t * 9);
    place(Cs.eng, p, yawTo(p, [1.8, 0, -3.2]) + (nervous ? 1.2 * ss((f - T.lens) / 12) : 0),
      mix(idle(t, 2), nervous ? GESTURES.shrug : { armR: [1.6 + 0.25 * polish, 0.1 + 0.2 * Math.cos(t * 9), 0.3], armL: [0.4, 0.1, 0.8] },
        { expr: nervous ? "panic" : f > T.wrong ? "nervous" : "smile", blink: blinkAt(fc, 2) }));
    B.buffer.visible = !nervous;
    B.buffer.position.set(p[0] - 0.55 + 0.12 * polish, 2.0 + 0.12 * Math.cos(t * 9), -2.95);
    const panic = f >= CLOSE - 4;
    place(Cs.kai, KAI_LAB, panic ? yawTo(KAI_LAB, [KAI_LAB[0] + 0.3, 0, KAI_LAB[2] + 1.6]) : yawTo(KAI_LAB, [-0.2, 0, -1.2]),
      mix(idle(t, 3), panic ? { armL: [0.6, 0.5, 2.3], armR: [0.6, 0.5, 2.3], headTilt: 0.12 * Math.sin(t * 20) } : GESTURES.think, wind,
        { expr: panic ? "panic" : "focused", blink: panic ? 0 : blinkAt(fc, 3) }));
  } else B.buffer.visible = false;
  if (beat === "turn") { // Kai + astronaut float beside the aperture, guide the glasses in, cheer on the word
    const done = f >= T.glasses + 3, bob = 0.08 * Math.sin(t * 1.3);
    const base = new THREE.Vector3(4.3, -1.7, 1.3).applyEuler(S.hubble.rotation), base2 = new THREE.Vector3(3.6, 1.2, -1.9).applyEuler(S.hubble.rotation);
    place(Cs.kai, [base.x, base.y + bob, base.z], -0.9, mix({ legL: 0.3, legR: -0.2, lean: 0.2 }, done ? GESTURES.cheer : { armL: [1.3, 0.2, 0.3], armR: [1.4, 0.1, 0.3] }, wind, { expr: done ? "victory" : "focused", blink: blinkAt(fc, 4) }));
    place(Cs.astro, [base2.x, base2.y - bob, base2.z], -2.3, mix({ legL: -0.25, legR: 0.35, lean: 0.25, headTilt: 0.2 }, done ? GESTURES.wave : { armL: [1.4, 0.0, 0.4], armR: [1.2, 0.3, 0.4] }, { expr: done ? "grin" : "smile", blink: blinkAt(fc, 5) }));
    Cs.kai.root.scale.setScalar(0.75); Cs.astro.root.scale.setScalar(0.75);
  }
  if (beat === "payoff") { // Kai on the sunburst stage: victory
    const win = f >= T.museum - 6;
    place(Cs.kai, KAI_MUSEUM, yawTo(KAI_MUSEUM, [0.4, 0, 1.5]) + (win ? 0 : -0.5),
      mix(idle(t, 6), win ? GESTURES.cheer : GESTURES.point, wind, { expr: win ? "victory" : "grin", blink: blinkAt(fc, 6) }));
  }

  cam.getWorldDirection(fwdV);
  fx.grade.set({ ...GRADES.day, vig: [0.12, 0.42] });
  return (
    <>
      <primitive object={W.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
        <primitive object={fx.printPass} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------------- 2D layers ----------------
const blurryPhoto = (
  <div style={{ position: "absolute", left: 300, top: 880, width: 480, height: 330, background: "#fff", border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, transform: "rotate(-4deg)", padding: 16 }}>
    <div style={{ width: "100%", height: "100%", background: "#0d1230", overflow: "hidden", position: "relative" }}>
      <div style={{ position: "absolute", inset: 0, filter: "blur(14px)", background: "radial-gradient(ellipse 38% 22% at 50% 50%, #fff6d8 0%, #c9b6ff 45%, rgba(120,90,220,0) 75%)" }} />
    </div>
    <div style={{ position: "absolute", right: -50, bottom: -36, background: C.red, color: "#fff", border: `5px solid ${C.ink}`, padding: "8px 18px 2px", fontFamily: FONT_DISPLAY, fontSize: 64, transform: "rotate(8deg)" }}>BLURRY!</div>
  </div>
);

/** context panels 2 (paper: the blurry photo) and 3 (yellow: Inky asks "?") as falling shards during the break */
const ContextPanels: React.FC<{ f: number; xf: (i: number) => string }> = ({ f, xf }) => (
  <>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[1]), transform: xf(1), background: C.paper }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htP" color={C.blue} size={22} r={3} /><rect width={1080} height={1920} fill="url(#htP)" opacity={0.18} /></svg>
      {blurryPhoto}
    </div>
    <div style={{ position: "absolute", inset: 0, clipPath: clipOf(PANELS[2]), transform: xf(2), background: C.yellow }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><HalftoneDefs id="htY" color={C.ray} size={24} r={7} /><rect width={1080} height={1920} fill="url(#htY)" /></svg>
      <Inky f={f} x={380} y={1840} size={380} mood="worried" />
      <div style={{ position: "absolute", left: 640, top: 1330, fontFamily: FONT_DISPLAY, fontSize: 420, lineHeight: 1, color: C.ink,
        transform: `rotate(${8 + 4 * Math.sin(on2s(f) * 0.3)}deg) scale(${0.85 + 0.15 * easeOutBack((f - T.s2 - 10) / 8)})`, WebkitTextStroke: `6px ${C.paper}` }}>?</div>
    </div>
  </>
);

/** SFX smash: a burst pops (at pop), then grows to cover the frame at the cut and shrinks away on the far side */
const SfxSmash: React.FC<{ f: number; text: string; at: number; pop?: number; x?: number; y?: number }> = ({ f, text, at, pop, x = 540, y = 820 }) => {
  const p0 = pop ?? at - 8;
  if (f < p0 || f > at + 9) return null;
  let w: number, yellow = 0;
  if (f < at - 8) w = 520 * easeOutBack((f - p0) / 6);                       // small pop on the word
  else if (f <= at) { const u = (f - (at - 8)) / 8; w = lerp(pop !== undefined ? 520 : 200, 5200, u * u); yellow = clamp((f - (at - 3)) / 2); }
  else { const u = (f - at) / 9; w = lerp(2600, 0, Math.sqrt(u)); yellow = clamp(1 - (f - at) / 3); }
  return (
    <>
      {yellow > 0 && <AbsoluteFill style={{ background: C.yellow, opacity: yellow }} />}
      <SfxBurst text={text} x={x} y={y} width={w} rot={-8 + (f - p0) * 0.6} />
    </>
  );
};

/** Inky splash: Inky leaps at the camera, ink floods the screen black (~10 f), then drains downward */
const InkySplash: React.FC<{ f: number; at: number }> = ({ f, at }) => {
  if (f < at - 16 || f > at + 14) return null;
  const leap = clamp((f - (at - 16)) / 9);
  const flood = clamp((f - (at - 8)) / 6), drain = clamp((f - (at + 5)) / 9);
  const cx = 540, cy = lerp(1500, 900, leap);
  const r = lerp(150, 1700, flood * flood);
  const blob = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, rr = r * (1 + 0.14 * Math.sin(i * 2.7 + f * 0.9) + 0.08 * Math.sin(i * 5.1));
    return `${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`;
  }).join(" ");
  const top = lerp(-120, 2100, drain * drain);
  const drips = Array.from({ length: 12 }, (_, i) => `${i * 98},${top + 60 + 70 * Math.abs(Math.sin(i * 1.9))} ${i * 98 + 49},${top - 10}`).join(" ");
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {drain <= 0 ? <polygon points={blob} fill={C.ink} /> : <polygon points={`0,1920 0,${top} ${drips} 1080,${top} 1080,1920`} fill={C.ink} />}
      </svg>
      {f < at - 2 && <div style={{ position: "absolute", inset: 0, opacity: 1 - flood }}>
        <Inky f={f} x={cx} y={cy + 420 * lerp(0.5, 1.6, leap)} size={lerp(320, 1100, leap)} stretch={0.25 * Math.sin(leap * Math.PI)} mood="wow" /></div>}
    </>
  );
};

export const HubbleC: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const f3 = f3dOf(f), beat = beatAt(f3), shot = shotAt(f3);
  const frozen = f >= FREEZE && f < FREEZE + FREEZE_LEN;
  const audio = (getInputProps() as { audio?: string }).audio;

  // canvas wrapper: panel 1 clip in context, falling shard during the break, iris-in on the lab, desaturate on freeze
  const brk = clamp((f - (T.s3 - BREAK)) / BREAK);
  const shard = (i: number) => {
    const u = clamp(brk * 1.25 - i * 0.12);
    return `translate(${(i - 1) * 140 * u}px, ${2300 * u * u}px) rotate(${(i % 2 ? -1 : 1) * (12 + 7 * i) * u}deg)`;
  };
  let wrap: React.CSSProperties = { position: "absolute", inset: 0 };
  if (beat === "context") wrap = { ...wrap, clipPath: clipOf(PANELS[0]), transform: shard(0), transformOrigin: "540px 380px" };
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
      {beat === "context" && <ContextPanels f={f} xf={shard} />}
      {shot === "close" && <SpeedLines f={f} cy={1920 * 0.42} hole={430} />}
      {beat === "payoff" && <Inky f={f} x={190} y={1840} size={300} mood="happy" stretch={f >= T.museum - 6 ? 0.12 * Math.abs(Math.sin(on2s(f) * 0.4)) : undefined} />}
      <Captions f={f} groups={CAPTIONS} hidden={!showCaps} y={beat === "context" ? 1440 : 1290} />
      <SfxSmash f={f} text="WAIT?!" at={T.s2} />
      <InkySplash f={f} at={T.s4} />
      <SfxSmash f={f} text="POW!" at={T.s5} pop={T.glasses} x={720} y={760} />
      {frozen && <YellowCaption text="Yep. That really happened." t={(f - FREEZE - 3) / 9} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

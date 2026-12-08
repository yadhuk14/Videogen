// Theme C shared kit for every Short: maths helpers, keyframed camera, the post chain (ink + bloom + tone + grade +
// print), per-beat tone setup, and the 2D transitions SfxSmash / InkySplash / panel-break shards.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, EffectPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "../videos/bridge/ink";
import { GradeEffect, GRADES } from "../videos/bridge/grade";
import { TONE } from "../videos/bridge/shade";
import { PrintEffect } from "./print";
import { C, BEAT_BG, BEAT_TONE, Beat } from "./c";
import { SfxBurst, Inky, easeOutBack } from "./overlay";

export type V3 = [number, number, number];
export type Key = { f: number; pos: V3; look: V3; fov: number };
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const yawTo = (p: V3, q: V3) => Math.atan2(q[0] - p[0], q[2] - p[2]);
export const kick = (f: number, at: number, amp = 0.06) => { const d = f - at; return d >= 0 && d < 7 ? amp * (1 - d / 7) * (d % 2 ? -1 : 1) : 0; };
export { easeOutBack };

/** eased camera between keys (smootherstep per segment) */
export function camKeys(K: Key[], f: number) {
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  const a = K[i], b = K[i + 1] ?? a, t = ss((f - a.f) / Math.max(1, b.f - a.f));
  return { pos: lv(a.pos, b.pos, t), look: lv(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
}

/** apply a camera pose (+ roll, + optional vertical view offset in px) */
export function applyCam(camera: THREE.Camera, c: { pos: V3; look: V3; fov: number }, roll = 0, offsetY = 0) {
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(roll);
  cam.fov = c.fov; cam.near = 0.1; cam.far = 2000;
  if (offsetY) cam.setViewOffset(1080, 1920, 0, offsetY, 1080, 1920); else cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

/** per-beat toon light + background */
export function applyBeatTone(scene: THREE.Scene, beat: Beat) {
  scene.background = new THREE.Color(BEAT_BG[beat]);
  const tn = BEAT_TONE[beat];
  TONE.uLitCol.value.set(...tn.lit); TONE.uShadeCol.value.set(...tn.shade); TONE.uShadeLift.value.set(...tn.lift);
  TONE.uLambert.value = tn.lambert; TONE.uSideK.value = 0.9; TONE.uTerm.value = tn.term; TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = tn.sat;
}

/** sun that follows the look target so shadows stay crisp */
export function aimSun(sun: THREE.DirectionalLight, look: V3, dir: V3, R = 7) {
  const tgt = new THREE.Vector3(...look);
  sun.position.copy(tgt).addScaledVector(new THREE.Vector3(...dir).normalize(), 30); sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
  const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 70; sc.updateProjectionMatrix();
}
export function makeSun(root: THREE.Object3D) {
  const sun = new THREE.DirectionalLight("#fff3e0", 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  root.add(sun, sun.target, new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55));
  return sun;
}

/** the Theme C post chain; returns the composer element + print effect (to tweak dots per beat) */
export function useThemeFx() {
  const { camera, scene } = useThree();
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
  const composer = (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
      <primitive object={fx.printPass} dispose={null} />
    </EffectComposer>
  );
  return { fx, composer };
}

/** SFX smash: a burst pops (at pop), grows to cover the frame at the cut, shrinks away on the far side */
export const SfxSmash: React.FC<{ f: number; text: string; at: number; pop?: number; x?: number; y?: number }> = ({ f, text, at, pop, x = 540, y = 820 }) => {
  const p0 = pop ?? at - 8;
  if (f < p0 || f > at + 9) return null;
  let w: number, yellow = 0;
  if (f < at - 8) w = 520 * easeOutBack((f - p0) / 6);
  else if (f <= at) { const u = (f - (at - 8)) / 8; w = lerp(pop !== undefined ? 520 : 200, 5200, u * u); yellow = clamp((f - (at - 3)) / 2); }
  else { const u = (f - at) / 9; w = lerp(2600, 0, Math.sqrt(u)); yellow = clamp(1 - (f - at) / 3); }
  return (
    <>
      {yellow > 0 && <AbsoluteFill style={{ background: C.yellow, opacity: yellow }} />}
      <SfxBurst text={text} x={x} y={y} width={w} rot={-8 + (f - p0) * 0.6} />
    </>
  );
};

/** a burst that pops on a word and holds (not a transition) */
export const SfxPop: React.FC<{ f: number; text: string; at: number; len?: number; x?: number; y?: number; w?: number; rot?: number }> = ({ f, text, at, len = 24, x = 540, y = 700, w = 620, rot = -6 }) => {
  if (f < at || f > at + len) return null;
  const out = clamp((f - (at + len - 5)) / 5);
  return <SfxBurst text={text} x={x} y={y} width={w * easeOutBack((f - at) / 6) * (1 - out)} rot={rot + (f - at) * 0.3} />;
};

/** Inky splash: Inky leaps at the camera, ink floods the screen black (~10 f), then drains downward */
export const InkySplash: React.FC<{ f: number; at: number }> = ({ f, at }) => {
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

/** panel-break shard transform for panel i, given break progress 0..1 */
export const shardXf = (brk: number, i: number) => {
  const u = clamp(brk * 1.25 - i * 0.12);
  return `translate(${(i - 1) * 140 * u}px, ${2300 * u * u}px) rotate(${(i % 2 ? -1 : 1) * (12 + 7 * i) * u}deg)`;
};

/** paper caption card used inside panels (Bangers, ink border, hard shadow) */
export const Card: React.FC<{ x: number; y: number; text: string; size?: number; bg?: string; color?: string; rot?: number; t?: number }> = ({ x, y, text, size = 96, bg = C.paper, color = C.ink, rot = -4, t = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${easeOutBack(t)})`, background: bg, color,
    border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, padding: "10px 30px 0", fontFamily: "Bangers, Impact, sans-serif", fontSize: size, lineHeight: 1.05, whiteSpace: "pre", textAlign: "center" }}>{text}</div>
);

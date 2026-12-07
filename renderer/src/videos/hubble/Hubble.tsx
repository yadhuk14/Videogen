// "The Telescope That Needed Glasses" (~25 s): our 3D toy cast in three code-built sets, timed to the voice.
// S1 space hook -> S2 control desk (blurry photo) -> S3 mirror lab (wrong shape, misplaced lens)
// -> S4 astronauts fit giant glasses on Hubble -> S5 museum twist. Post chain = the template's (ink -> lens -> bloom
// -> neutral tone map -> grade), house style applied. Every value is a pure function of the frame.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback, NOINK } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, gradeFor } from "../bridge/grade";
import { LOOK, LIGHTS } from "../bridge/lights";
import { TONE } from "../bridge/shade";
import { applyHouse } from "../../house/style";
import { ToyRig, Pose } from "../../toys/rig";
import { walk, idle, blinkAt, mix, GESTURES } from "../../toys/pose";
import type { Outfit } from "../bridge/toon";
import { buildSpace, buildLab, buildMuseum } from "./sets";
import { T } from "./timing";

applyHouse((getInputProps() as { house?: string }).house, LOOK, LIGHTS, GRADES);
export const HUBBLE_FRAMES = T.total;

type V3 = [number, number, number];
type Key = { f: number; pos: V3; look: V3; fov: number };
const ss = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); }; // smootherstep
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------------- shots ----------------
type ShotId = 1 | 2 | 3 | 4 | 5;
const shotAt = (f: number): ShotId => (f < T.s2 ? 1 : f < T.s3 ? 2 : f < T.s4 ? 3 : f < T.s5 ? 4 : 5);
const SET: Record<ShotId, "space" | "lab" | "museum"> = { 1: "space", 2: "lab", 3: "lab", 4: "space", 5: "museum" };
const keys = (): Record<ShotId, Key[]> => ({
  1: [{ f: 0, pos: [15, 5.5, 19], look: [0.5, -0.5, 0], fov: 42 }, { f: T.s2 - 1, pos: [8.2, 1.4, 6.6], look: [1.8, 0, 0], fov: 38 }],
  2: [{ f: T.s2, pos: [-0.7, 2.35, 0.4], look: [-3.0, 1.45, -3.4], fov: 40 }, { f: T.s3 - 1, pos: [-1.1, 2.2, -0.2], look: [-3.0, 1.45, -3.4], fov: 38 }],
  3: [{ f: T.s3, pos: [3.6, 2.2, 3.2], look: [1.6, 1.9, -3.0], fov: 42 }, { f: T.tool - 6, pos: [3.0, 2.1, 2.4], look: [1.4, 1.95, -3.0], fov: 40 },
      { f: T.tool + 20, pos: [-1.0, 2.55, 2.3], look: [0.35, 1.8, -1.3], fov: 40 }, { f: T.s4 - 1, pos: [-0.85, 2.5, 2.0], look: [0.35, 1.8, -1.3], fov: 38 }],
  4: [{ f: T.s4, pos: [15.5, 3.2, 3.6], look: [2.6, 0.0, -0.9], fov: 42 }, { f: T.glasses, pos: [13.2, 1.9, 2.0], look: [2.8, -0.2, -1.0], fov: 40 }, { f: T.s5 - 1, pos: [12.6, 1.8, 1.7], look: [2.8, -0.2, -1.0], fov: 39 }],
  5: [{ f: T.s5, pos: [0.45, 1.65, -1.05], look: [0, 1.5, -2.4], fov: 30 }, { f: T.s5 + 40, pos: [0.55, 1.65, -0.95], look: [0, 1.5, -2.4], fov: 30 },
      { f: T.museum, pos: [2.4, 1.75, 2.9], look: [0, 1.2, -1.8], fov: 40 }, { f: T.total - 1, pos: [2.2, 1.7, 2.6], look: [0, 1.2, -1.8], fov: 40 }],
});
function camAt(f: number) {
  const id = shotAt(f), K = keys()[id];
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  const a = K[i], b = K[i + 1], t = ss((f - a.f) / Math.max(1, b.f - a.f));
  return { id, pos: lv(a.pos, b.pos, t), look: lv(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
}
const kick = (f: number, at: number, amp = 0.06) => { const d = f - at; return d >= 0 && d < 7 ? amp * (1 - d / 7) * (d % 2 ? -1 : 1) : 0; };

// ---------------- cast ----------------
const SCIENTIST: Outfit = { jacket: "#f4f4f2", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2b2b2b", skin: "#c99067" };
const ENGINEER: Outfit = { jacket: "#f08a2c", pants: "#2f4f7a", boots: "#3b2a22", hat: "cap", cap: "#f4d03f", skin: "#f5c9a0" };
const ASTRO: Outfit = { jacket: "#f3f4f7", pants: "#f3f4f7", boots: "#9aa1ad", hat: "helmet", skin: "#ffe2c2" };
const ASTRO2: Outfit = { ...ASTRO, skin: "#ecd0b6" };
const KIDO: Outfit = { jacket: "#e2453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#e0a640", build: "kid", skin: "#ffe2c2" };
const MUM: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0" };

const fwdV = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const space = buildSpace(), lab = buildLab(), museum = buildMuseum();
    root.add(space.root, lab.root, museum.root);
    const sun = new THREE.DirectionalLight("#fff3e0", 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    const hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    root.add(sun, sun.target, hemi);
    const rig = (o: Outfit) => { const r = new ToyRig(o); root.add(r.root); return r; };
    const cast = { sci: rig(SCIENTIST), eng: rig(ENGINEER), a1: rig(ASTRO), a2: rig(ASTRO2), kid: rig(KIDO), mum: rig(MUM) };
    return { root, space, lab, museum, sun, cast };
  }, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);

  const t = f / 30;
  const c = camAt(f), id = c.id, set = SET[id];
  const cam = camera as THREE.PerspectiveCamera;
  const k = kick(f, T.glasses) + kick(f, T.lens, 0.03);
  cam.position.set(c.pos[0], c.pos[1] + k, c.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(...c.look);
  cam.rotateZ((id === 4 ? -0.07 : id === 1 ? 0.05 : 0.0) + k * 0.5);
  cam.fov = c.fov; cam.near = 0.1; cam.far = 2000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cam.layers.enable(NOINK);

  // ---- sets + light (sun fitted around the look target, two-tone uniforms per set) ----
  W.space.root.visible = set === "space"; W.lab.root.visible = set === "lab"; W.museum.root.visible = set === "museum";
  const L = LIGHTS.day;
  const space = set === "space";
  TONE.uLitCol.value.set(...(space ? [1.7, 1.6, 1.45] as V3 : L.lit)); TONE.uShadeCol.value.set(...(space ? [0.2, 0.23, 0.42] as V3 : L.shade));
  TONE.uShadeLift.value.set(...(space ? [0.03, 0.04, 0.12] as V3 : L.lift)); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
  TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = LOOK.day.sat;
  const tgt = new THREE.Vector3(...c.look);
  const sunDir = space ? new THREE.Vector3(0.6, 0.55, 0.55) : set === "lab" ? new THREE.Vector3(0.55, 0.8, 0.45) : new THREE.Vector3(-0.45, 0.8, 0.55);
  W.sun.position.copy(tgt).addScaledVector(sunDir.normalize(), 30); W.sun.target.position.copy(tgt); W.sun.target.updateMatrixWorld();
  const sc = W.sun.shadow.camera; const R = space ? 9 : 7; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 70; sc.updateProjectionMatrix();

  // ---- props per shot ----
  const S = W.space, B = W.lab, M = W.museum, C = W.cast;
  S.hubble.rotation.set(0.05 * Math.sin(t * 0.4), 0.35 + 0.02 * t, 0.06);
  S.earth.rotation.y = 0.8 + t * 0.01;
  const gIn = ss((f - (T.glasses - 40)) / 40); // glasses glide onto the aperture, landing on the word
  const ap = new THREE.Vector3(3.25, 0, 0).applyEuler(S.hubble.rotation);
  S.glasses.visible = id === 4;
  S.glasses.position.copy(ap).add(new THREE.Vector3(1.6 * (1 - gIn), 0.9 * (1 - gIn), 0).applyEuler(S.hubble.rotation));
  S.glasses.scale.setScalar(1.45); S.glasses.rotation.copy(S.hubble.rotation); S.glasses.rotateZ(0.25 * (1 - gIn));
  const tb = (f - T.s2) / 30;
  (B.screen.material as THREE.MeshBasicMaterial).color.setScalar(0.9 + 0.1 * Math.sin(t * 8));
  const lensOff = ss((f - T.lens) / 10);
  B.lens.position.set(0.32 * lensOff, 0.12 * lensOff, 0.55 + 0.0 * lensOff); B.lens.rotation.z = 0.6 * lensOff;
  M.specs.rotation.y = 0.35 + 0.15 * Math.sin(t * 0.8);

  // ---- cast poses (hidden when not in their set) ----
  for (const r of Object.values(C)) r.root.visible = false;
  const place = (r: ToyRig, p: V3, yaw: number, pose: Pose) => { r.root.visible = true; r.root.position.set(...p); r.root.rotation.set(0, yaw, 0); r.pose(pose); };
  const yawTo = (p: V3, q: V3) => Math.atan2(q[0] - p[0], q[2] - p[2]);
  if (id === 2) { // scientist at the desk turns from the blurry screen to the lens: shock
    const turn = ss((tb - 0.9) / 0.35), p: V3 = [-2.9, 0, -2.75];
    place(C.sci, p, lerp(yawTo(p, [-3.2, 0, -3.85]), yawTo(p, c.pos), turn),
      mix(idle(t, 1), turn > 0.5 ? GESTURES.shrug : { armL: [0.8, 0.1, 1.2], armR: [0.8, 0.1, 1.2] }, { expr: turn > 0.5 ? "shock" : "neutral", blink: blinkAt(f, 1) }));
  }
  if (id === 3) { // engineer polishing the mirror, then nervous when the lens slips
    const p: V3 = [2.6, 0, -2.25], nervous = f >= T.lens + 4;
    const polish = Math.sin(t * 9);
    place(C.eng, p, yawTo(p, [1.8, 0, -3.2]) + (nervous ? 1.2 * ss((f - T.lens) / 12) : 0),
      mix(idle(t, 2), nervous ? GESTURES.shrug : { armR: [1.6 + 0.25 * polish, 0.1 + 0.2 * Math.cos(t * 9), 0.3], armL: [0.4, 0.1, 0.8] },
        { expr: nervous ? "nervous" : f > T.tool ? "neutral" : "smile", blink: blinkAt(f, 2) }));
    B.buffer.visible = !nervous;
    const hand = new THREE.Vector3(); C.eng.root.updateMatrixWorld(true);
    B.buffer.position.set(p[0] - 0.55 + 0.12 * polish, 2.0 + 0.12 * Math.cos(t * 9), -2.95);
  } else B.buffer.visible = false;
  if (id === 4) { // two astronauts float beside the aperture, guiding the glasses in, cheer on the word
    const done = f >= T.glasses + 3;
    const base = new THREE.Vector3(4.3, -1.7, 1.3).applyEuler(S.hubble.rotation), base2 = new THREE.Vector3(3.6, 1.2, -1.9).applyEuler(S.hubble.rotation);
    const bob = 0.08 * Math.sin(t * 1.3);
    place(C.a1, [base.x, base.y + bob, base.z], -0.9, mix({ legL: 0.3, legR: -0.2, lean: 0.2 }, done ? GESTURES.cheer : { armL: [1.3, 0.2, 0.3], armR: [1.4, 0.1, 0.3] }, { expr: done ? "laugh" : "grin", blink: blinkAt(f, 3) }));
    place(C.a2, [base2.x, base2.y - bob, base2.z], -2.3, mix({ legL: -0.25, legR: 0.35, lean: 0.25, headTilt: 0.2 }, done ? GESTURES.wave : { armL: [1.4, 0.0, 0.4], armR: [1.2, 0.3, 0.4] }, { expr: done ? "relief_open" : "smile", blink: blinkAt(f, 4) }));
    C.a1.root.scale.setScalar(0.75); C.a2.root.scale.setScalar(0.75);
  }
  if (id === 5) { // museum: kid laughs at the famous glasses, mum points
    const pk: V3 = [0.9, 0, -1.3], pm: V3 = [-0.9, 0, -1.1];
    const laugh = f >= T.museum - 6;
    place(C.kid, pk, yawTo(pk, [0, 0, -2.4]) + (laugh ? 0.5 : 0), mix(idle(t, 5), laugh ? GESTURES.cheer : {}, { expr: laugh ? "laugh" : "shock", blink: blinkAt(f, 5) }));
    place(C.mum, pm, yawTo(pm, [0, 0, -2.4]), mix(idle(t, 6), GESTURES.point, { expr: laugh ? "grin" : "smile", blink: blinkAt(f, 6) }));
  }

  // ---- lens: focus on the action, wides sharp ----
  cam.getWorldDirection(fwdV);
  const focusPt = id === 2 ? new THREE.Vector3(-2.9, 1.5, -2.75) : id === 3 ? (f > T.tool ? new THREE.Vector3(-0.1, 1.75, -1.2) : new THREE.Vector3(2.4, 1.6, -2.4))
    : id === 5 ? (f < T.s5 + 50 ? new THREE.Vector3(0, 1.5, -2.4) : new THREE.Vector3(0.9, 1.0, -1.3)) : tgt;
  fx.lens.focus = Math.max(0.3, focusPt.clone().sub(cam.position).dot(fwdV));
  fx.lens.cInf = id === 1 ? 0 : id === 4 ? 5 : id === 5 ? 12 : 11;
  gradeFor(fx.grade, "day");
  noInkFallback(W.root);
  return (
    <>
      <primitive object={W.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};

export const HubbleShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= T.s2 && f < T.s2 + 4 ? [1, 0.75, 0.45, 0.2][f - T.s2] : 0; // white flash after the hook
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: "#151f4a" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.1, far: 2000 }}>
        <Inner />
      </ThreeCanvas>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

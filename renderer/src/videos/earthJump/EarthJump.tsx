// "What if all 8 billion people jumped at once?" (user's script, tightened to ~25 s). Theme C, copied from paperJet.
// A toy planet with a face, covered in a crowd of tiny people; Kai stands on top with a ring of toy jumpers.
// Colour script: HOOK red (close on Kai, countdown 3-2-1) -SFX "JUMP!"-> paper (everyone airborne, Earth recoils a
// hair) -Inky splash-> night (orbit around the Sun: "out of orbit?" -> NOPE; "< 1 atom") -SFX "1 M/S?!"-> blue (crowd
// piles up in shells: 27 sextillion jumpers, 21 zeros) -Inky splash-> yellow sunburst ("technically yes", bored Earth).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noInkFallback, NOINK } from "../bridge/ink";
import { twoTone } from "../bridge/shade";
import { ToyRig, ToyOutfit } from "../../toys/rig";
import { blinkAt, mix, GESTURES } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const EARTHJUMP_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s3 ? "context" : f < T.s4 ? "conflict" : f < T.s5 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);
const R = 3; // planet radius (toy scale)

// ---------------- camera ----------------
const K: Key[] = [
  { f: 0, pos: [0.15, 4.05, 3.4], look: [0, 3.75, 0.4], fov: 40 },
  { f: 40, pos: [0.3, 4.15, 4.6], look: [0, 3.55, 0.4], fov: 40 },
  { f: 84, pos: [1.0, 4.6, 9.0], look: [0, 2.6, 0], fov: 42 },
  { f: T.s1 - 1, pos: [1.6, 4.4, 11.5], look: [0, 2.2, 0], fov: 42 },
  { f: T.s1, pos: [-2.5, 2.5, 16.5], look: [0, 0.6, 0], fov: 44 },
  { f: T.moves, pos: [-1.2, 2.2, 15.5], look: [0, 0.4, 0], fov: 44 },
  { f: T.s3 - 1, pos: [0.5, 2.0, 15.2], look: [0, 0.2, 0], fov: 44 },
  { f: T.s3, pos: [0.0, -3.0, 40], look: [0, -6.5, 0], fov: 46 },
  { f: T.atom - 4, pos: [1.5, -4.0, 37], look: [0, -6.5, 0], fov: 46 },
  { f: T.atom + 6, pos: [1.2, 1.6, 15], look: [0, 0.2, 0], fov: 42 },
  { f: T.s4 - 1, pos: [1.6, 1.6, 14], look: [0, 0.4, 0], fov: 42 },
  { f: T.s4, pos: [-1.8, 1.4, 14], look: [0, 0.3, 0], fov: 44 },
  { f: T.num, pos: [-1.0, 1.5, 16], look: [0, 0.2, 0], fov: 44 },
  { f: T.s5 - 1, pos: [0.8, 2.0, 21], look: [0, 0.6, 0], fov: 44 },
  { f: T.s5, pos: [-1.0, 3.6, 13.5], look: [0, 1.9, 0], fov: 42 },
  { f: T.barely - 10, pos: [0.6, 3.0, 12.5], look: [0, 1.4, 0], fov: 42 },
  { f: T.total, pos: [0.2, 1.4, 10.5], look: [0, 0.2, 0], fov: 42 },
];
function camAt(f: number) {
  // consecutive keys (s-1 / s) are hard cuts hidden by a transition
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  if (K[i + 1].f - K[i].f <= 1 && f >= K[i + 1].f) return camKeys(K.slice(i + 1), f);
  return camKeys(K.slice(i), f);
}

// ---------------- helpers ----------------
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const BALL = new THREE.SphereGeometry(1, 32, 20);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const UP = new THREE.Vector3(0, 1, 0);
const dirOf = (th: number, az: number) => new THREE.Vector3(Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az));

function planetTexture() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#2f6db5"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 7; i++) {           // chunky comic continents
    const cx = rnd(i, 1) * 1024, cy = 110 + rnd(i, 2) * 290, r = 60 + rnd(i, 3) * 70;
    g.fillStyle = i % 3 ? C.yellow : "#F5C400"; g.beginPath();
    for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, rr = r * (1 + 0.28 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 7 + i * 2)); g.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr); }
    g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke();
  }
  g.fillStyle = C.paper; g.fillRect(0, 0, 1024, 34); g.fillRect(0, 478, 1024, 34);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// tiny crowd person: pill body + head ball (merged), stands on +y, origin at feet; 0.34 m tall
function personGeo() {
  const body = new THREE.CapsuleGeometry(0.06, 0.12, 4, 10); body.translate(0, 0.12, 0);
  const head = new THREE.SphereGeometry(0.065, 12, 8); head.translate(0, 0.29, 0);
  return mergeGeometries([body.toNonIndexed(), head.toNonIndexed()]);
}
const FACE_DIR = dirOf(1.72, 0);         // the planet's face looks down the +z axis, just below the equator
type Crowd = { meshes: THREE.InstancedMesh[]; items: { mi: number; idx: number; n: THREE.Vector3; layer: number; ph: number }[] };
function buildCrowd(parent: THREE.Object3D): Crowd {
  const cols = [C.red, C.paper, C.yellow, "#5b8fd6"];
  const pts: { n: THREE.Vector3; layer: number }[] = [];
  const shells = [[0, 700], [1, 900], [2, 1100], [3, 1300]] as const;
  for (const [layer, N] of shells) {
    for (let i = 0; i < N; i++) {          // fibonacci sphere
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996 + layer;
      const n = new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a));
      if (n.angleTo(FACE_DIR) < 0.62) continue;                       // keep the face clear
      if (layer === 0 && n.z > 0.2 && n.y > 0.72) continue;           // room for Kai + the toy jumpers
      pts.push({ n, layer });
    }
  }
  const geo = personGeo();
  const counts = cols.map((_, c) => pts.filter((_, i) => i % 4 === c).length);
  const meshes = cols.map((col, c) => { const m = new THREE.InstancedMesh(geo, phong({ color: col, shininess: 30 }), counts[c]); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; });
  const used = [0, 0, 0, 0];
  const items = pts.map((p, i) => ({ mi: i % 4, idx: used[i % 4]++, n: p.n, layer: p.layer, ph: rnd(i, 5) }));
  return { meshes, items };
}

const TOY_OUTFITS: ToyOutfit[] = [
  cast({ jacket: C.red, pants: C.ink, boots: C.ink, hat: "hair", hair: "#5a3a22", skin: "#f5c9a0" }),
  cast({ jacket: C.yellow, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067" }),
  cast({ jacket: C.paper, pants: C.red, boots: C.ink, hat: "hair", hair: "#8a5a2b", skin: "#ffe2c2", build: "kid" }),
  cast({ jacket: "#5b8fd6", pants: C.ink, boots: C.ink, hat: "hair", hair: C.ink, skin: "#ecd0b6", build: "stout" }),
  cast({ jacket: C.red, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: "#c99067", build: "kid" }),
  cast({ jacket: C.yellow, pants: C.ink, boots: C.ink, hat: "hair", hair: "#5a3a22", skin: "#f5c9a0" }),
];
const TOY_SPOTS: [number, number][] = [[0.42, -0.62], [0.45, 0.62], [0.62, -1.05], [0.64, 1.05], [0.3, -1.5], [0.3, 1.5]];

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const planet = new THREE.Group(); root.add(planet);
    mesh(new THREE.SphereGeometry(R, 96, 64), lam({ map: planetTexture() }), planet);
    // face: eyes (white + pupil), bored lids, smile
    const face = new THREE.Group(); planet.add(face);
    face.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), FACE_DIR);
    const eyes: { white: THREE.Object3D; pupil: THREE.Object3D; lid: THREE.Object3D }[] = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.62, 0.15, R - 0.12); face.add(e);
      const white = mesh(BALL, phong({ color: "#ffffff", shininess: 80 }), e); white.scale.set(0.42, 0.52, 0.28);
      const pupil = mesh(BALL, lam({ color: C.ink }), e); pupil.scale.set(0.17, 0.2, 0.1); pupil.position.z = 0.24;
      const lid = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#2f6db5" }), e); lid.scale.set(0.45, 0.55, 0.31);
      eyes.push({ white, pupil, lid });
    }
    const mouth = mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 24, Math.PI), lam({ color: C.ink }), face); mouth.position.set(0, -0.62, R - 0.06); mouth.rotation.z = Math.PI;
    const crowd = buildCrowd(planet);
    const toys = TOY_OUTFITS.map((o) => { const r = new ToyRig(o); const g = new THREE.Group(); g.add(r.root); planet.add(g); return { rig: r, g }; });
    const kai = new ToyRig(KAI); const kaiG = new THREE.Group(); kaiG.add(kai.root); planet.add(kaiG);
    // down arrow under the planet (Earth recoils) + up arrows (jumpers push off)
    const arrow = (color: string) => {
      const s = new THREE.Shape(); s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0.2, 1.0); s.lineTo(0.5, 1.0); s.lineTo(0, 1.6); s.lineTo(-0.5, 1.0); s.lineTo(-0.2, 1.0); s.closePath();
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color, toneMapped: false })); root.add(m); return m;
    };
    const downA = arrow(C.blue), upA = [arrow(C.red), arrow(C.red)];
    // space: Sun at the bottom of an orbit ring drawn in the picture plane; stars
    const space = new THREE.Group(); root.add(space);
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(3.6, 48, 32), new THREE.MeshBasicMaterial({ color: C.yellow, toneMapped: false })); sunBall.position.set(0, -16, -1); sunBall.layers.set(NOINK); space.add(sunBall);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(5.4, 48), new THREE.MeshBasicMaterial({ color: "#F5C400", transparent: true, opacity: 0.35, toneMapped: false })); glow.position.set(0, -16, -1.5); glow.layers.set(NOINK); space.add(glow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(16, 0.07, 8, 200), new THREE.MeshBasicMaterial({ color: C.paper, toneMapped: false })); ring.position.set(0, -16, 0); ring.layers.set(NOINK); space.add(ring);
    for (let i = 0; i < 90; i++) { const st = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: i % 5 ? C.paper : C.yellow, toneMapped: false })); st.scale.setScalar(0.06 + rnd(i, 9) * 0.12); st.position.set((rnd(i, 1) - 0.5) * 60, (rnd(i, 2) - 0.5) * 70 - 5, -20 - rnd(i, 3) * 20); st.layers.set(NOINK); space.add(st); }
    const burst = buildSunburst([0, 0.5, -20], 34); root.add(burst.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, planet, eyes, mouth, crowd, toys, kai, kaiG, downA, upA, space, burst, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f);

  // ---- the jump: everyone leaves the ground at JUMP!, hangs (comic time), lands as the conflict starts ----
  const LAND = T.s3 - 14;
  const air = (d: number) => { const u = clamp((fc - T.jump - d) / (LAND - T.jump - d)); return u <= 0 || u >= 1 ? 0 : Math.min(1, Math.sin(u * Math.PI) * 1.6); };
  const crouch = fc >= T.one && fc < T.jump ? sm(fc, T.one, 10) : 0;
  // Earth recoils a hair (exaggerated) while everyone is up
  const recoil = sm(f, T.moves - 2, 12) * (1 - sm(f, LAND - 4, 12));
  const nudge = beat === "conflict" ? 0.25 * Math.sin(clamp((f - T.nope + 14) / 16) * Math.PI) : 0;
  W.planet.position.set(0, -0.45 * recoil + nudge, 0);
  W.planet.rotation.y = 0.15 * Math.sin(t * 0.25) + (beat === "payoff" ? -0.08 : 0);

  // ---- crowd: shell 0 always; shells 1-3 pile up while the number of jumpers needed grows ----
  const shellOn = [1, sm(f, T.need, 14), sm(f, T.num + 8, 14), sm(f, T.thats, 14)];
  const tmp = new THREE.Object3D(), q = new THREE.Quaternion();
  for (const it of W.crowd.items) {
    const on = it.layer === 0 ? 1 : beat === "turn" ? shellOn[it.layer] : 0;
    const hop = it.layer === 0 ? 0.55 * air(it.ph * 6) - 0.04 * crouch : 0.04 * Math.abs(Math.sin(t * 6 + it.ph * 9));
    q.setFromUnitVectors(UP, it.n);
    tmp.position.copy(it.n).multiplyScalar(R + it.layer * 0.3 + hop); tmp.quaternion.copy(q);
    tmp.rotateY(it.ph * 6.28); tmp.scale.setScalar(Math.max(0.0001, on));
    tmp.updateMatrix(); W.crowd.meshes[it.mi].setMatrixAt(it.idx, tmp.matrix);
  }
  W.crowd.meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });

  // ---- toy jumpers + Kai on the top of the planet ----
  const jumping = fc >= T.jump && fc < LAND;
  W.toys.forEach(({ rig, g }, i) => {
    const [th, az] = TOY_SPOTS[i], n = dirOf(th, az);
    g.quaternion.setFromUnitVectors(UP, n);
    g.position.copy(n).multiplyScalar(R + 0.85 * air(i * 1.5) - 0.02);
    rig.root.scale.setScalar(i === 2 || i === 4 ? 0.36 : 0.5); rig.root.rotation.y = -az * 0.35;
    const p = jumping ? mix(GESTURES.cheer, { legL: -0.5, legR: 0.4, kneeL: 0.12, kneeR: 0.1 }) : crouch > 0 ? { lean: 0.25 * crouch, kneeL: 0.05, kneeR: 0.05, armL: [-0.6, 0.2, 0.3] as V3, armR: [-0.6, 0.2, 0.3] as V3 } : beat === "turn" ? mix(GESTURES.shrug) : {};
    rig.pose(mix(p, { expr: jumping ? (i % 2 ? "victory" : "laugh") : beat === "conflict" ? "nervous" : beat === "turn" ? "shock" : "grin", blink: blinkAt(fc, i + 3) }));
  });
  const kn = dirOf(0.12, 0);
  W.kaiG.quaternion.setFromUnitVectors(UP, kn);
  W.kaiG.position.copy(kn).multiplyScalar(R + 1.0 * air(0) - 0.02);
  W.kai.root.scale.setScalar(0.6);
  const count = fc >= T.three && fc < T.jump;
  const kaiPose = jumping ? mix(GESTURES.cheer, { legL: -0.6, legR: 0.5, kneeL: 0.12 })
    : count ? { armR: [0.4, 2.5, 0.2] as V3, armL: [0.5, 0.2, 0.6] as V3, lean: 0.12 * crouch, headNod: -0.05 }
      : beat === "hook" ? mix(GESTURES.point, { armR: [1.2, 0.6, 0.1] as V3 })
        : beat === "conflict" ? mix(GESTURES.think) : beat === "turn" ? (f < T.thats ? mix(GESTURES.shrug) : mix(GESTURES.point))
          : f >= T.tech && f < T.earth2 ? mix(GESTURES.shrug) : f >= T.earth2 ? { armR: [1.1, -0.2, 0.1] as V3, headNod: 0.2 } : mix(GESTURES.wave);
  const kaiExpr = jumping ? "victory" : beat === "hook" ? (count ? "focused" : "grin") : beat === "conflict" ? (f >= T.nope ? "dazed" : "focused") : beat === "turn" ? (f >= T.num ? "shock" : "nervous") : f >= T.earth2 ? "laugh" : "grin";
  W.kai.pose(mix(kaiPose, { expr: kaiExpr, blink: blinkAt(fc, 1), wind: t * 6 }));

  // ---- Earth's face: looks up at the jumpers, wide-eyed at the recoil, bored at the end ----
  const lookUp = jumping ? 0.08 : 0, wide = recoil;
  const bored = beat === "payoff" ? sm(f, T.earth2, 10) * 1.0 : 0;
  const blink = blinkAt(fc, 7);
  W.eyes.forEach((e, i) => {
    e.pupil.position.set((i ? -1 : 1) * 0.02 + (beat === "conflict" ? 0.06 * Math.sin(t * 3) : 0), lookUp + 0.02, 0.24);
    e.white.scale.set(0.42 * (1 + 0.15 * wide), 0.52 * (1 + 0.2 * wide), 0.28);
    const close = Math.max(bored * 0.55, blink);
    e.lid.visible = close > 0.05; e.lid.rotation.x = lerp(-1.6, 1.6, close);
  });
  W.mouth.scale.set(1 - 0.3 * wide, beat === "conflict" || wide > 0.3 ? -0.6 : 1 - 0.7 * bored, 1);

  // ---- arrows (context only) ----
  W.downA.visible = f >= T.moves && f < LAND; W.downA.rotation.z = Math.PI; W.downA.position.set(0, -R - 0.5 - 0.45 * recoil, 1.2); W.downA.scale.setScalar(1.3 * clamp((f - T.moves) / 6));
  W.upA.forEach((a, i) => { a.visible = f >= T.fly && f < LAND; a.position.set(i ? 2.3 : -2.3, R + 0.8 + 0.15 * Math.sin(t * 6 + i), 0.8); a.rotation.z = i ? -0.35 : 0.35; a.scale.setScalar(0.9 * clamp((f - T.fly - i * 3) / 6)); });

  // ---- sets per beat ----
  W.space.visible = beat === "conflict" || beat === "turn"; W.space.children.forEach((c, i) => { if (beat === "turn" && i < 3) c.visible = false; else c.visible = true; });
  W.burst.root.visible = beat === "payoff"; W.burst.rays.rotation.z = -f * 0.004;

  // ---- camera + look ----
  const c = camAt(f);
  const k = kick(f, T.jump, 0.06) + kick(f, LAND, 0.1) + kick(f, T.nope, 0.08) + kick(f, T.num + 8, 0.06) + kick(f, T.tech, 0.05);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.05 : beat === "conflict" ? -0.04 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, [0, 0.5, 0], [0.4, 0.9, 0.6], beat === "turn" ? 6 : 5);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

// ---------------- 2D cards ----------------
const NEED = ["8 BILLION", "80 BILLION", "1 TRILLION", "1 QUADRILLION", "1 QUINTILLION", "1 SEXTILLION", "27 SEXTILLION"];
const Zeros: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.thats || f >= T.s5 - 6) return null;
  const n = Math.round(clamp((f - (T.thats + 22)) / (T.zeros + 6 - (T.thats + 22))) * 21);
  const digits = "27" + "0".repeat(n);
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const lines = grouped.length > 15 ? [grouped.slice(0, grouped.length - 15), grouped.slice(grouped.length - 15)] : [grouped];
  return <Card x={540} y={430} text={lines.join("\n")} size={92} bg={C.yellow} rot={-2} t={(f - T.thats) / 7} />;
};

export const EarthJump: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  const cd = f >= T.three && f < T.jump ? (f < T.two ? ["3", T.three] : f < T.one ? ["2", T.two] : ["1", T.one]) as [string, number] : null;
  const needI = Math.min(NEED.length - 1, Math.floor(clamp((f - T.need) / (T.num + 10 - T.need)) * (NEED.length - 1) + 0.0001));
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.1, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {/* hook */}
      {f < T.three && <Card x={540} y={300} text={"8 BILLION PEOPLE\nJUMP AT ONCE?!"} size={104} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {cd && <Card x={540} y={330} text={cd[0]} size={300} bg={C.paper} rot={cd[0] === "2" ? 5 : -5} t={(f - cd[1]) / 5} />}
      {/* context */}
      {beat === "context" && f >= T.fly && f < T.moves && <Card x={540} y={300} text={"BILLIONS\nIN THE AIR!"} size={100} bg={C.yellow} rot={-3} t={(f - T.fly) / 7} />}
      {beat === "context" && f >= T.moves && <Card x={540} y={300} text={"EARTH GETS\nPUSHED ⬇"} size={100} bg={C.paper} rot={3} t={(f - T.moves) / 7} />}
      {/* conflict */}
      {beat === "conflict" && f < T.nope && <Card x={540} y={300} text={"KNOCK EARTH OUT\nOF ITS ORBIT?"} size={92} bg={C.red} color={C.paper} rot={-3} t={(f - T.s3 - 4) / 7} />}
      {beat === "conflict" && f >= T.nope + 18 && f < T.atom && <Card x={540} y={300} text={"NOT EVEN CLOSE"} size={100} bg={C.paper} rot={3} t={(f - T.nope - 18) / 7} />}
      {beat === "conflict" && f >= T.atom && <Card x={540} y={300} text={"EARTH MOVES\n< 1 ATOM WIDE"} size={100} bg={C.yellow} rot={-3} t={(f - T.atom) / 7} />}
      {/* turn */}
      {beat === "turn" && f < T.thats && <Card x={540} y={220} text={"GOAL: EARTH AT 1 M/S"} size={78} bg={C.paper} rot={-2} t={(f - T.s4 - 6) / 7} />}
      {beat === "turn" && f >= T.need && f < T.thats && <Card x={540} y={420} text={`JUMPERS NEEDED:\n${NEED[needI]}`} size={needI === NEED.length - 1 ? 104 : 92} bg={needI === NEED.length - 1 ? C.red : C.yellow} color={needI === NEED.length - 1 ? C.paper : C.ink} rot={needI % 2 ? 2 : -2} t={needI === NEED.length - 1 ? (f - T.num - 10) / 6 + 0.3 : 1} />}
      {beat === "turn" && f >= T.thats && <Card x={540} y={210} text={"21 ZEROS!"} size={84} bg={C.red} color={C.paper} rot={3} t={(f - T.zeros + 4) / 7} />}
      <Zeros f={f} />
      {/* payoff */}
      {beat === "payoff" && f >= T.tech && f < T.earth2 && <Card x={540} y={320} text={"TECHNICALLY…\nYES!"} size={120} bg={C.paper} rot={-3} t={(f - T.tech) / 7} />}
      {beat === "payoff" && f < T.tech && <Card x={540} y={300} text={"CAN WE MOVE\nTHE PLANET?"} size={100} bg={C.paper} rot={2} t={(f - T.s5 - 6) / 7} />}
      {beat === "payoff" && f >= T.earth2 && <Card x={540} y={320} text={"EARTH:\n\"DID SOMETHING\nHAPPEN?\""} size={92} bg={C.red} color={C.paper} rot={3} t={(f - T.earth2) / 7} />}
      <SfxPop f={f} text="WHOOSH!" at={T.fly - 6} len={18} x={760} y={640} w={520} rot={6} />
      <SfxPop f={f} text="NOPE!" at={T.nope} len={18} x={560} y={720} w={600} rot={-6} />
      <SfxPop f={f} text="ZZZ…" at={T.barely + 4} len={40} x={820} y={700} w={420} rot={8} />
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" || (beat === "turn" && f >= T.num) ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s3 - 8 && f < T.s3 + 6) || (f >= T.s5 - 8 && f < T.s5 + 6)} y={1290} />
      <SfxSmash f={f} text="JUMP!" at={T.s1} />
      <InkySplash f={f} at={T.s3} />
      <SfxSmash f={f} text="1 M/S?!" at={T.s4} />
      <InkySplash f={f} at={T.s5} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

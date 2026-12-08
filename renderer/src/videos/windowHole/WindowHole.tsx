// "The tiny hole in an airplane window" (user's script, tightened to ~22 s). Theme C, copied from paperJet.
// Sets: a cabin wall with one window (3 panes, breather hole in the middle pane), an airliner exterior at night with Kai
// riding on top, and a yellow sunburst stage. Colour script: HOOK red (push in on the hole) -SFX "HUH?"-> paper
// ("a mistake?" "NOPE!") -Inky splash-> night (35,000 ft, thin air outside, pressurised cabin, arrows push out)
// -SFX "YOU SEE…"-> blue (exploded panes, cabin air flows through the hole, outer pane takes the strain, middle = backup,
// fog clears) -Inky splash-> yellow sunburst ("not a defect: a tiny lifesaver").
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { twoTone } from "../bridge/shade";
import { ToyRig } from "../../toys/rig";
import { blinkAt, mix, GESTURES, idle } from "../../toys/pose";
import { C, BEAT_BG, Beat, KAI, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Captions, Inky } from "../../theme/overlay";
import { V3, Key, clamp, ss, lerp, kick, camKeys, applyCam, applyBeatTone, aimSun, makeSun, useThemeFx, SfxSmash, SfxPop, InkySplash, Card } from "../../theme/kit";
import { T } from "./timing";
import { CAPTIONS } from "./captions";

export const WINDOWHOLE_FRAMES = T.total;
const beatAt = (f: number): Beat => (f < T.s1 ? "hook" : f < T.s2 ? "context" : f < T.s3 ? "conflict" : f < T.s4 ? "turn" : "payoff");
const sm = (f: number, a: number, len: number) => ss((f - a) / len);

const WIN_Y = 1.2;                  // window centre height (cabin)
const HOLE_Y = -0.52;               // breather hole, window-local
const PLANE_X = 300, STAGE_X = 600;

// ---------------- camera ----------------
const K: Key[] = [
  { f: 0, pos: [0.7, 1.3, 3.9], look: [0.4, 1.1, 0], fov: 40 },
  { f: 40, pos: [0.35, 1.1, 2.6], look: [0.12, 0.95, 0], fov: 38 },
  { f: 78, pos: [0.06, 0.72, 0.95], look: [0, WIN_Y + HOLE_Y, 0], fov: 34 },
  { f: T.s1 - 1, pos: [0.04, 0.7, 0.8], look: [0, WIN_Y + HOLE_Y, 0], fov: 34 },
  { f: T.s1, pos: [0.95, 1.25, 2.9], look: [0.35, 1.05, 0], fov: 40 },
  { f: T.s2 - 1, pos: [0.75, 1.2, 2.6], look: [0.3, 1.05, 0], fov: 40 },
  { f: T.s2, pos: [PLANE_X + 1.8, 2.0, 7.5], look: [PLANE_X + 0.3, 1.1, 0], fov: 44 },
  { f: T.cabin, pos: [PLANE_X + 1.0, 1.7, 6.0], look: [PLANE_X + 0.3, 1.1, 0], fov: 44 },
  { f: T.push - 1, pos: [PLANE_X + 0.8, 1.6, 5.6], look: [PLANE_X + 0.3, 1.0, 0], fov: 44 },
  { f: T.push, pos: [PLANE_X - 4.2, 1.3, 3.8], look: [PLANE_X - 1.0, 0.5, 0.9], fov: 44 },
  { f: T.s3 - 1, pos: [PLANE_X - 4.6, 1.5, 4.4], look: [PLANE_X - 0.8, 0.6, 0.9], fov: 44 },
  { f: T.s3, pos: [2.4, 1.7, 2.6], look: [0, 1.15, -0.1], fov: 40 },
  { f: T.three + 20, pos: [2.9, 1.6, 1.8], look: [0, 1.1, -0.1], fov: 40 },
  { f: T.breather + 6, pos: [1.2, 0.85, 1.0], look: [0, WIN_Y + HOLE_Y, -0.1], fov: 38 },
  { f: T.gap + 6, pos: [1.6, 0.9, 0.9], look: [0, WIN_Y + HOLE_Y + 0.1, -0.25], fov: 40 },
  { f: T.outer + 10, pos: [2.6, 1.4, 0.2], look: [0, 1.1, -0.4], fov: 40 },
  { f: T.middle + 10, pos: [2.5, 1.5, 1.4], look: [0, 1.1, -0.1], fov: 40 },
  { f: T.fog - 14, pos: [0.4, 1.25, 3.0], look: [0, 1.15, 0], fov: 40 },
  { f: T.s4 - 1, pos: [0.2, 1.2, 2.7], look: [0, 1.15, 0], fov: 40 },
  { f: T.s4, pos: [STAGE_X + 0.3, 1.5, 4.6], look: [STAGE_X, 1.2, 0], fov: 42 },
  { f: T.total, pos: [STAGE_X - 0.1, 1.4, 4.0], look: [STAGE_X, 1.2, 0], fov: 42 },
];
function camAt(f: number) {
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  if (K[i + 1].f - K[i].f <= 1 && f >= K[i + 1].f) return camKeys(K.slice(i + 1), f);
  return camKeys(K.slice(i), f);
}

// ---------------- helpers ----------------
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 32, 20);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const grp = (p: THREE.Object3D, at: V3 = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

function rrect(w: number, h: number, r: number, path: THREE.Path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r); path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h); path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
const ringGeo = (w: number, h: number, r: number, t: number, depth: number) => {
  const s = rrect(w, h, r) as THREE.Shape; s.holes.push(rrect(w - 2 * t, h - 2 * t, Math.max(0.01, r - t), new THREE.Path()));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
};
const glassMat = (op = 0.28) => new THREE.MeshPhongMaterial({ color: "#cfe8ff", transparent: true, opacity: op, shininess: 140, specular: new THREE.Color("#ffffff"), depthWrite: false, side: THREE.DoubleSide });
const PW = 1.0, PH = 1.4, PR = 0.42;

function arrow(color: string) {
  const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.12, 0.6); s.lineTo(0.3, 0.6); s.lineTo(0, 1.0); s.lineTo(-0.3, 0.6); s.lineTo(-0.12, 0.6); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  return m;
}

/** three-pane window (inner scratch pane, middle pane with the breather hole, outer pane), facing +z */
function buildWindow(parent: THREE.Object3D, at: V3) {
  const root = grp(parent, at);
  const pane = (rim: string, op: number, scale = 1) => {
    const g = grp(root);
    const gl = new THREE.Mesh(new THREE.ShapeGeometry(rrect(PW * scale, PH * scale, PR * scale) as THREE.Shape, 16), glassMat(op)); gl.layers.set(NOINK); g.add(gl);
    const r = mesh(ringGeo(PW * scale, PH * scale, PR * scale, 0.035, 0.03), lam({ color: rim }), g); r.position.z = -0.015;
    return g;
  };
  const outer = pane(C.red, 0.22, 1.04), middle = pane(C.blue, 0.22, 1.0), inner = pane("#d8d8d8", 0.18, 0.98);
  const hole = mesh(new THREE.CircleGeometry(0.022, 20), new THREE.MeshBasicMaterial({ color: C.ink, toneMapped: false }), middle); hole.position.set(0, HOLE_Y, 0.004);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: C.red, toneMapped: false })); ring.position.set(0, HOLE_Y, 0.02); ring.layers.set(NOINK); middle.add(ring);
  const fog = new THREE.Mesh(new THREE.ShapeGeometry(rrect(PW * 0.98, PH * 0.98, PR) as THREE.Shape, 16), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  fog.layers.set(NOINK); root.add(fog);
  const strain = new THREE.Mesh(new THREE.ShapeGeometry(rrect(PW * 1.02, PH * 1.02, PR) as THREE.Shape, 16), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  strain.layers.set(NOINK); outer.add(strain); strain.position.z = 0.003;
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(rrect(PW, PH, PR) as THREE.Shape, 16), new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  glow.layers.set(NOINK); middle.add(glow); glow.position.z = 0.002;
  const air = Array.from({ length: 14 }, () => { const b = mesh(BALL, lam({ color: "#5b8fd6" }), root); b.scale.setScalar(0.022); return b; });
  return { root, outer, middle, inner, hole, ring, fog, strain, glow, air };
}
type Win = ReturnType<typeof buildWindow>;

function buildCabin(root: THREE.Object3D) {
  const cab = grp(root);
  // wall with a rounded window opening (extruded shape with a hole), bezel, shade, seat back
  const s = new THREE.Shape(); s.moveTo(-6, -2); s.lineTo(6, -2); s.lineTo(6, 4.5); s.lineTo(-6, 4.5); s.closePath();
  s.holes.push(rrect(PW + 0.16, PH + 0.16, PR + 0.06, new THREE.Path()).clone() as THREE.Path);
  const wallG = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 20 });
  const wall = grp(cab, [0, WIN_Y, -0.35]);
  mesh(wallG, lam({ color: "#f1e6cf" }), wall);
  const bezel = mesh(ringGeo(PW + 0.36, PH + 0.36, PR + 0.14, 0.12, 0.06), lam({ color: "#ffffff" }), wall); bezel.position.z = 0.5;
  const shade = mesh(BOX, lam({ color: "#e9dcc0" }), wall); shade.scale.set(PW + 0.1, 0.25, 0.04); shade.position.set(0, PH / 2 + 0.05, 0.25);
  const floor = mesh(BOX, lam({ color: C.blue }), cab); floor.scale.set(12, 0.2, 8); floor.position.set(0, -0.1, 3);
  const seat = grp(cab, [-1.1, 0, 1.0]);
  { const b = mesh(BOX, lam({ color: C.red }), seat); b.scale.set(0.9, 1.3, 0.25); b.position.y = 0.9; const c = mesh(BOX, lam({ color: C.red }), seat); c.scale.set(0.9, 0.22, 0.8); c.position.set(0, 0.45, 0.35);
    const hr = mesh(BOX, lam({ color: C.paper }), seat); hr.scale.set(0.6, 0.3, 0.27); hr.position.y = 1.5; }
  const win = buildWindow(cab, [0, WIN_Y, 0]);
  win.outer.position.z = -0.22; win.middle.position.z = -0.1; win.inner.position.z = 0.04;
  // outside: clouds stream past
  const clouds = Array.from({ length: 10 }, (_, i) => {
    const cl = grp(cab, [0, WIN_Y - 1.5 + rnd(i, 1) * 2.5, -4 - rnd(i, 2) * 10]); cl.scale.setScalar(0.6 + rnd(i, 3) * 0.9);
    for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55], [0.3, 0.4, 0.55]] as const) { const b = mesh(BALL, lam({ color: "#ffffff" }), cl); b.position.set(cx, cy, 0); b.scale.setScalar(r); }
    return cl;
  });
  return { cab, wall, win, clouds, seat };
}

function buildPlane(root: THREE.Object3D) {
  const set = grp(root, [PLANE_X, 0, 0]);
  const plane = grp(set);
  const white = phong({ color: "#ffffff", shininess: 60 }), blue = phong({ color: C.blue, shininess: 60 }), red = phong({ color: C.red, shininess: 60 });
  const fus = mesh(new THREE.CapsuleGeometry(1, 8, 12, 32), white, plane); fus.rotation.z = Math.PI / 2;
  const stripe = mesh(new THREE.CapsuleGeometry(1.005, 8, 12, 32), blue, plane); stripe.rotation.z = Math.PI / 2; stripe.scale.set(1, 1, 1); stripe.position.y = -0.25; stripe.scale.set(0.4, 1, 1.0);
  const wins: THREE.Object3D[] = [];
  for (let i = 0; i < 14; i++) { const w = mesh(BALL, lam({ color: "#9fd0ff" }), plane); w.scale.set(0.11, 0.15, 0.04); w.position.set(3.4 - i * 0.55, 0.22, 0.975); wins.push(w); }
  for (const s of [-1, 1]) { const w = mesh(BOX, blue, plane); w.scale.set(2.2, 0.15, 5.5); w.position.set(-0.4, -0.55, s * 3.6); w.rotation.y = s * 0.35; }
  const fin = mesh(BOX, red, plane); fin.scale.set(1.6, 2.2, 0.12); fin.position.set(-4.6, 1.6, 0); fin.rotation.z = -0.4;
  const st = mesh(BOX, red, plane); st.scale.set(1.0, 0.1, 3.4); st.position.set(-4.7, 0.4, 0);
  for (const s of [-1, 1]) { const e = mesh(CYL, white, plane); e.rotation.z = Math.PI / 2; e.scale.set(0.4, 1.4, 0.4); e.position.set(0.2, -1.05, s * 2.6); }
  const arrows = wins.slice(1, 9).map((w) => { const a = arrow(C.red); a.rotation.x = Math.PI / 2; a.position.set(w.position.x, w.position.y, 1.0); plane.add(a); return a; });
  const clouds = Array.from({ length: 16 }, (_, i) => {
    const cl = grp(set, [0, -5 - rnd(i, 1) * 3, -2 - rnd(i, 2) * 14]); cl.scale.setScalar(1.2 + rnd(i, 3) * 1.6);
    for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55], [0.3, 0.4, 0.55]] as const) { const b = mesh(BALL, lam({ color: "#dfe6f2" }), cl); b.position.set(cx, cy, 0); b.scale.setScalar(r); }
    return cl;
  });
  const stars = grp(set);
  for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: i % 4 ? C.paper : C.yellow, toneMapped: false })); s.scale.setScalar(0.05 + rnd(i, 7) * 0.08); s.position.set((rnd(i, 4) - 0.5) * 50, 1 + rnd(i, 5) * 25, -25 - rnd(i, 6) * 10); s.layers.set(NOINK); stars.add(s); }
  return { set, plane, arrows, clouds };
}

function buildStage(root: THREE.Object3D) {
  const st = grp(root, [STAGE_X, 0, 0]);
  const burst = buildSunburst([STAGE_X, 1.5, -8], 18); root.add(burst.root);
  const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(30, 0.2, 20); floor.position.y = -0.1; st.add(floor);
  const ped = mesh(CYL, lam({ color: C.red }), st); ped.scale.set(0.45, 0.5, 0.45); ped.position.set(-0.55, 0.25, 0);
  const win = buildWindow(st, [-0.55, 1.35, 0]);
  win.outer.position.z = -0.12; win.middle.position.z = 0; win.inner.position.z = 0.12;
  const frame = mesh(ringGeo(PW + 0.2, PH + 0.2, PR + 0.08, 0.1, 0.34), lam({ color: "#ffffff" }), win.root); frame.position.z = -0.17;
  return { st, burst, win };
}

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    const root = new THREE.Group();
    const cabin = buildCabin(root), plane = buildPlane(root), stage = buildStage(root);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, cabin, plane, stage, kai, sun };
  }, []);
  const { fx, composer } = useThemeFx();
  const fc = on2s(f), t = fc / 30, beat = beatAt(f), Cb = W.cabin, P = W.plane, S = W.stage, Wn: Win = Cb.win;
  const inCabin = beat !== "conflict" && beat !== "payoff";
  Cb.cab.visible = inCabin; P.set.visible = beat === "conflict"; S.st.visible = S.burst.root.visible = beat === "payoff";

  // ---------------- cabin + window ----------------
  Cb.clouds.forEach((cl, i) => { const x0 = (rnd(i, 9) - 0.5) * 24; cl.position.x = ((x0 - f * 0.06 + 12) % 24 + 24) % 24 - 12; });
  const explode = beat === "turn" ? sm(f, T.three - 4, 22) * (1 - sm(f, T.fog - 20, 14)) : 0;
  Cb.wall.visible = !(beat === "turn" && explode > 0.02);
  Wn.inner.position.z = 0.04 + 0.55 * explode; Wn.middle.position.z = -0.1; Wn.outer.position.z = -0.22 - 0.55 * explode;
  const ringOn = (beat === "hook" && f >= T.s1 - 40) || beat === "context" || (beat === "turn" && f >= T.breather - 4 && f < T.gap + 10);
  Wn.ring.visible = ringOn; Wn.ring.scale.setScalar(1 + 0.18 * Math.sin(t * 9));
  // cabin air through the hole into the middle-outer gap
  const flowOn = beat === "turn" && f >= T.breather && f < T.outer + 30;
  Wn.air.forEach((b, i) => {
    const u = ((fc - T.breather) * 0.035 + i / 14) % 1;
    const zIn = Wn.inner.position.z - 0.1, zMid = Wn.middle.position.z, zOut = Wn.outer.position.z;
    const sx = (rnd(i, 1) - 0.5) * 0.5, sy = (rnd(i, 2) - 0.5) * 0.6;
    let p: V3;
    if (u < 0.5) { const v = u / 0.5; p = [lerp(sx, 0, v), lerp(HOLE_Y + 0.25 + sy * 0.3, HOLE_Y, v), lerp(zIn, zMid, v)]; }
    else { const v = (u - 0.5) / 0.5; p = [lerp(0, sx * 1.4, v), lerp(HOLE_Y, HOLE_Y + 0.4 + sy, v), lerp(zMid, (zMid + zOut) / 2, Math.min(1, v * 2))]; }
    b.position.set(...p); b.visible = flowOn;
  });
  (Wn.strain.material as THREE.MeshBasicMaterial).opacity = beat === "turn" && f >= T.outer ? 0.35 * sm(f, T.outer, 8) * (0.75 + 0.25 * Math.sin(t * 8)) * (1 - sm(f, T.middle, 10)) : 0;
  Wn.outer.scale.setScalar(beat === "turn" && f >= T.outer && f < T.middle ? 1 + 0.03 * Math.abs(Math.sin(t * 8)) : 1);
  (Wn.glow.material as THREE.MeshBasicMaterial).opacity = beat === "turn" && f >= T.middle ? 0.3 * sm(f, T.middle, 8) * (1 - sm(f, T.fog - 24, 10)) : 0;
  const fogA = beat === "turn" ? sm(f, T.fog - 26, 12) * (1 - sm(f, T.fog + 2, 16)) : 0;
  (Wn.fog.material as THREE.MeshBasicMaterial).opacity = 0.8 * fogA; Wn.fog.visible = fogA > 0.01; Wn.fog.position.z = -0.16;

  // ---------------- plane exterior ----------------
  P.plane.position.y = 0.12 * Math.sin(t * 1.3); P.plane.rotation.set(0.03 * Math.sin(t * 0.9), 0, 0.02 * Math.sin(t * 1.1));
  P.clouds.forEach((cl, i) => { const x0 = (rnd(i, 3) - 0.5) * 60; cl.position.x = ((x0 - f * 0.3 + 30) % 60 + 60) % 60 - 30; });
  P.arrows.forEach((a, i) => { const on = f >= T.push - 2; a.visible = on; const u = ((fc - T.push + i * 4) % 20) / 20; a.position.z = 1.0 + 0.25 * u; a.scale.setScalar(0.8 * clamp((f - T.push - i) / 6)); });

  // ---------------- stage ----------------
  S.win.root.rotation.y = 0.35 + 0.1 * Math.sin(t * 1.2);
  S.win.ring.visible = true; S.win.ring.scale.setScalar(1.2 + 0.25 * Math.sin(t * 9));
  S.win.root.position.y = 1.35 + 0.04 * Math.sin(t * 2);

  // ---------------- Kai ----------------
  let kp: V3 = [0.8, 0, 0.95], ky = -0.45, kpose = {}, kexpr: string = "grin", ks = 0.82;
  if (beat === "hook") { kpose = mix(GESTURES.point, { armR: [1.3, 0.1, 0.15] as V3, headYaw: -0.4, headNod: 0.1 }); kexpr = f < 50 ? "grin" : "shock"; }
  else if (beat === "context") { kp = [0.95, 0, 0.7]; ky = -0.3; kpose = f < T.notA ? mix(GESTURES.shrug) : mix(GESTURES.wave, { armR: [0.6, 1.2, 1.4] as V3, headTilt: 0.15 * Math.sin(t * 14) }); kexpr = f < T.notA ? "nervous" : "grin"; }
  else if (beat === "conflict") { kp = [PLANE_X + 0.4, 0.98 + 0.12 * Math.sin(t * 1.3), 0.1]; ky = 0.25; ks = 0.6;
    kpose = mix(GESTURES.sit, f >= T.push ? { armL: [0.6, 0.5, 2.3] as V3, armR: [0.6, 0.5, 2.3] as V3 } : f >= T.thin ? { armR: [0.3, 2.3, 0.4] as V3, headYaw: 0.3 } : {});
    kexpr = f >= T.push ? "panic" : f >= T.thin ? "shock" : "victory"; }
  else if (beat === "turn") { kp = [-1.0, 0, 0.9]; ky = 0.55; ks = 0.82;
    kpose = f < T.breather ? mix(GESTURES.point, { armR: [1.2, 0.3, 0.1] as V3 }) : f < T.fog - 20 ? mix(GESTURES.think) : mix(GESTURES.cheer);
    kexpr = f < T.breather ? "grin" : f < T.fog - 20 ? "focused" : "victory"; }
  else { kp = [STAGE_X + 0.75, 0, 0.5]; ky = -0.35; ks = 0.9;
    kpose = f < T.saver ? mix(GESTURES.point, { armR: [1.3, 0.5, 0.1] as V3, headYaw: -0.3 }) : mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6)) });
    kexpr = f < T.saver ? "grin" : "victory"; }
  if (beat === "hook" || beat === "context") kpose = mix(idle(t, 3), kpose);
  W.kai.root.position.set(...kp); W.kai.root.rotation.set(0, ky, 0); W.kai.root.scale.setScalar(ks);
  W.kai.pose(mix(kpose, { expr: kexpr as never, blink: blinkAt(fc, 1), wind: t * (beat === "conflict" ? 14 : 5) }));

  // ---------------- camera + look ----------------
  const c = camAt(f);
  const k = kick(f, T.notA, 0.03) + kick(f, T.push, 0.06) + kick(f, T.outer, 0.02) + kick(f, T.saver, 0.04);
  c.pos = [c.pos[0], c.pos[1] + k, c.pos[2]];
  applyCam(camera, c, (beat === "hook" ? 0.04 : beat === "conflict" ? -0.04 : 0) + k * 0.4);
  camera.layers.enable(NOINK);
  applyBeatTone(scene, beat);
  aimSun(W.sun, c.look, [0.5, 0.9, 0.7], beat === "conflict" ? 10 : 5);
  fx.print.set("dots", beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={W.root} dispose={null} />{composer}</>);
};

export const WindowHole: React.FC = () => {
  useThemeFonts();
  const f = useCurrentFrame();
  const beat = beatAt(f);
  const audio = (getInputProps() as { audio?: string }).audio;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[beat] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.05, far: 2000 }}>
        <Inner f={f} />
      </ThreeCanvas>
      {/* hook */}
      {beat === "hook" && f < 62 && <Card x={540} y={250} text={"LOOK CLOSER…"} size={110} bg={C.yellow} rot={-3} t={(f + 4) / 7} />}
      {beat === "hook" && f >= 62 && <Card x={540} y={250} text={"WHY IS THIS\nHOLE HERE?!"} size={110} bg={C.yellow} rot={3} t={(f - 62) / 7} />}
      {/* context */}
      {beat === "context" && f < T.notA && <Card x={540} y={250} text={"A FACTORY\nMISTAKE?"} size={104} bg={C.paper} rot={-3} t={(f - T.s1 - 4) / 7} />}
      <SfxPop f={f} text="NOPE!" at={T.notA - 2} len={16} x={540} y={420} w={620} rot={-6} />
      {/* conflict */}
      {beat === "conflict" && f >= T.ft && f < T.thin && <Card x={540} y={250} text={"35,000 FT"} size={130} bg={C.yellow} rot={-3} t={(f - T.ft) / 7} />}
      {beat === "conflict" && f >= T.thin && f < T.cabin && <Card x={540} y={250} text={"OUTSIDE:\nTHIN AIR"} size={110} bg={C.paper} rot={3} t={(f - T.thin) / 7} />}
      {beat === "conflict" && f >= T.cabin && f < T.push && <Card x={540} y={250} text={"INSIDE:\nPRESSURISED"} size={110} bg={C.blue} color={C.paper} rot={-3} t={(f - T.cabin) / 7} />}
      {beat === "conflict" && f >= T.push && <Card x={540} y={250} text={"PUSHING ON\nEVERY WINDOW!"} size={104} bg={C.red} color={C.paper} rot={3} t={(f - T.push) / 7} />}
      {/* turn */}
      {beat === "turn" && f >= T.three && f < T.breather && <Card x={540} y={250} text={"3 PANES!"} size={130} bg={C.paper} rot={-3} t={(f - T.three) / 7} />}
      {beat === "turn" && f >= T.breather && f < T.outer && <Card x={540} y={250} text={"BREATHER HOLE:\nCABIN AIR IN"} size={96} bg={C.yellow} rot={3} t={(f - T.breather) / 7} />}
      {beat === "turn" && f >= T.outer && f < T.middle && <Card x={540} y={250} text={"OUTER PANE:\nTAKES THE STRAIN"} size={96} bg={C.red} color={C.paper} rot={-3} t={(f - T.outer) / 7} />}
      {beat === "turn" && f >= T.middle && f < T.fog - 10 && <Card x={540} y={250} text={"MIDDLE PANE:\nBACKUP ✓"} size={100} bg={C.yellow} rot={3} t={(f - T.middle) / 7} />}
      {beat === "turn" && f >= T.fog - 10 && <Card x={540} y={250} text={"+ NO FOG!"} size={120} bg={C.paper} rot={-3} t={(f - T.fog + 10) / 7} />}
      {/* payoff */}
      {beat === "payoff" && f < T.saver && <Card x={540} y={250} text={"NOT A DEFECT ✗"} size={110} bg={C.paper} rot={-3} t={(f - T.s4 - 4) / 7} />}
      {beat === "payoff" && f >= T.saver && <Card x={540} y={250} text={"A TINY\nLIFESAVER ✓"} size={120} bg={C.red} color={C.paper} rot={3} t={(f - T.saver) / 7} />}
      <Inky f={f} x={900} y={1850} size={240} mood={beat === "conflict" ? "worried" : beat === "payoff" ? "happy" : "wow"} />
      <Captions f={f} groups={CAPTIONS} hidden={(f >= T.s2 - 8 && f < T.s2 + 6) || (f >= T.s4 - 8 && f < T.s4 + 6)} y={1290} />
      <SfxSmash f={f} text="HUH?" at={T.s1} />
      <InkySplash f={f} at={T.s2} />
      <SfxSmash f={f} text="YOU SEE…" at={T.s3} />
      <InkySplash f={f} at={T.s4} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

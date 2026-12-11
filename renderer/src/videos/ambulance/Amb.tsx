// "ആംബുലൻസിനായി ബസിന് പച്ച?" (what if Kerala signals cleared the way for ambulances). Theme C, Malayalam voice.
// One engine, many cuts: a Script is a list of Scenes (start frame, act, colour beat, transition, cards). Every act
// poses the same Kerala hospital corridor (world.ts): bus, auto, cars, two ambulances, cross traffic, pedestrians,
// a downstream jam, signals at three junctions, radio rings + signal links, plus a sunburst stage for the outro.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, continueRender, delayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { noInkFallback, NOINK } from "../bridge/ink";
import { ToyRig } from "../../toys/rig";
import { blinkAt, mix, GESTURES, walk, idle } from "../../toys/pose";
import type { Pose } from "../../toys/rig";
import { C, BEAT_BG, Beat, KAI, cast, on2s, useThemeFonts } from "../../theme/c";
import { buildSunburst } from "../../theme/stage";
import { Inky, SfxBurst, easeOutBack, type CapGroup } from "../../theme/overlay";
import { V3, clamp, ss, lerp, lv, kick, applyBeatTone, aimSun, makeSun, useThemeFx, InkySplash } from "../../theme/kit";
import { lam, BOX, mesh, grp } from "../../theme/build";
import { buildCorridor, makeBus, makeCar, makeAuto, makeAmbulance, flashBar, makeRings, ringsAt, makeLink, JZ, STOP, LANE, ROAD_W, HOSP_Z, Amb } from "./world";

export type Act = "hook" | "queue" | "trial" | "saved" | "jam" | "link" | "clear" | "second" | "two" | "turn" | "first" | "measure" | "outro"
  | "corridor" | "detect" | "plan" | "closed" | "reroute" | "pilot" | "mirror";
export type CardSpec = { at: number; text: string; bg?: string; color?: string; big?: boolean };
export type Scene = { a: number; act: Act; beat: Beat; tr?: "splash" | "smash" | "cut"; sfx?: string; cards?: CardSpec[]; pop?: { at: number; text: string } ; opt?: Record<string, number> };
export type Thumb = { title: string; sub?: string; kai?: V3; kaiYaw?: number; kaiS?: number; kaiExpr?: string };
export type Script = { total: number; scenes: Scene[]; caps: CapGroup[]; audio?: string; label?: string; thumb?: Thumb };

const FONT_ML = "'Baloo Chettan 2', 'Noto Sans Malayalam', sans-serif";
let mlFont: Promise<unknown> | null = null;
function useMlFont() {
  const [h] = React.useState(() => delayRender("ml font"));
  React.useEffect(() => {
    if (!mlFont) { const ff = new FontFace("Baloo Chettan 2", `url(${staticFile("fonts/BalooChettan2-var.ttf")}) format("truetype")`, { weight: "400 800" }); mlFont = ff.load().then((x) => document.fonts.add(x)); }
    mlFont.then(() => continueRender(h), () => continueRender(h));
  }, [h]);
}

// ---------------------------------------------------------------- scene lookup
function sceneAt(S: Script, f: number) {
  let i = 0; while (i < S.scenes.length - 1 && f >= S.scenes[i + 1].a) i++;
  const sc = S.scenes[i], end = i + 1 < S.scenes.length ? S.scenes[i + 1].a : S.total;
  return { sc, i, u: f - sc.a, d: end - sc.a };
}
const STAGE_X = 600;
type CamPose = { pos: V3; look: V3; fov: number };
const glide = (a: CamPose, b: CamPose, t: number): CamPose => ({ pos: lv(a.pos, b.pos, ss(t)), look: lv(a.look, b.look, ss(t)), fov: lerp(a.fov, b.fov, ss(t)) });

// ---------------------------------------------------------------- world
function useWorld() {
  return useMemo(() => {
    const root = new THREE.Group();
    const W = buildCorridor(root);
    const bus = makeBus(root), auto = makeAuto(root);
    const carA = makeCar(root, C.blue), carB = makeCar(root, "#2f9e6a");
    const amb1 = makeAmbulance(root), amb2 = makeAmbulance(root);
    const jamCols = [C.blue, "#ff8c1a", "#7b4fa0", "#2f9e6a", "#d9d2c2", C.red, "#3a3a3a", C.yellow];
    const jam = Array.from({ length: 12 }, (_, i) => (i % 4 === 3 ? makeAuto(root) : makeCar(root, jamCols[i % jamCols.length])));
    const cross = Array.from({ length: 4 }, (_, i) => (i === 1 ? makeAuto(root) : makeCar(root, [C.red, C.yellow, "#ff8c1a", C.blue][i])));
    const peds = [cast({ jacket: "#ff8c1a", pants: C.ink, boots: C.ink, hair: C.ink, skin: "#c99067" }), cast({ jacket: "#2f9e6a", pants: "#f4f1ea", boots: C.ink, hair: C.ink, skin: "#ecd0b6", dress: "#2f9e6a" }), cast({ jacket: C.paper, pants: "#f4f1ea", boots: C.ink, hair: "#555555", skin: "#c99067" })]
      .map((o) => { const r = new ToyRig(o); root.add(r.root); return r; });
    const rings1 = makeRings(root), ringsSig = makeRings(root, 3, "#9fd4ff");
    const sigPos = (i: number): V3 => [-ROAD_W / 2 - 0.8, 4.6, STOP(i) + 0.3];
    const links = [makeLink(root, sigPos(0), sigPos(1), 9), makeLink(root, sigPos(1), sigPos(2), 9)];
    const bridge = makeLink(root, [0, 3, 0], [0, 3, -10], 3, "#9fd4ff");
    // paths drawn on the road (straight vs right turn), each a row of flat discs
    const mkPath = (color: string) => { const g = grp(root); const ds = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.layers.set(NOINK); g.add(m); return m; }); return { g, ds }; };
    const pathA = mkPath(C.yellow), pathB = mkPath("#9fd4ff");
    const xMark = grp(root); { for (const r of [0.8, -0.8]) { const b = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: C.red, toneMapped: false })); b.scale.set(3.4, 0.08, 0.6); b.rotation.y = r; b.layers.set(NOINK); xMark.add(b); } }
    // outro stage
    const stage = grp(root, [STAGE_X, 0, 0]);
    const burst = buildSunburst([STAGE_X, 2.5, -14], 26); root.add(burst.root);
    const floor = new THREE.Mesh(BOX, burst.floorMat); floor.receiveShadow = true; floor.scale.set(60, 0.2, 40); floor.position.y = -0.1; stage.add(floor);
    const sBus = makeBus(stage), sAmb = makeAmbulance(stage);
    const kai = new ToyRig(KAI); root.add(kai.root);
    const sun = makeSun(root);
    noInkFallback(root);
    return { root, W, bus, auto, carA, carB, amb1, amb2, jam, cross, peds, rings1, ringsSig, links, bridge, pathA, pathB, xMark, stage, burst, sBus, sAmb, kai, sun };
  }, []);
}
type WorldT = ReturnType<typeof useWorld>;

const put = (o: THREE.Object3D, x: number, z: number, yaw = 0, y = 0) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.visible = true; };
const HEAD_S = 0, HEAD_N = Math.PI, HEAD_E = -Math.PI / 2, HEAD_W = Math.PI / 2; // -z (south-ish, away), +z, +x, -x
/** right turn from our lane at junction j (bezier) — returns position + yaw for u in 0..1 */
function rightTurn(j: number, u: number): [number, number, number] {
  const jz = JZ[j];
  const p0 = [-LANE, jz + ROAD_W / 2 + 3], p1 = [-LANE, jz - LANE], p2 = [ROAD_W / 2 + 6, jz - LANE];
  const v = clamp(u), a = (1 - v) * (1 - v), b = 2 * v * (1 - v), c = v * v;
  const x = a * p0[0] + b * p1[0] + c * p2[0], z = a * p0[1] + b * p1[1] + c * p2[1];
  const dx = 2 * (1 - v) * (p1[0] - p0[0]) + 2 * v * (p2[0] - p1[0]), dz = 2 * (1 - v) * (p1[1] - p0[1]) + 2 * v * (p2[1] - p1[1]);
  return [x, z, Math.atan2(-dx, -dz)];
}

type KaiSpec = { at: V3; yaw: number; s: number; pose: Pose; expr: string };

/** poses the world for one act; returns the camera + Kai */
function act(Wd: WorldT, sc: Scene, u: number, d: number, f: number): { cam: CamPose; kai: KaiSpec; stage?: boolean } {
  const { W } = Wd;
  const t = u / 30, T = d / 30, fc = on2s(f);
  const vis = (o: THREE.Object3D, v: boolean) => { o.visible = v; };
  // defaults: everything hidden / red / calm
  [Wd.bus, Wd.auto, Wd.carA, Wd.carB, Wd.amb1.root, Wd.amb2.root, ...Wd.jam, ...Wd.cross].forEach((o) => vis(o, false));
  Wd.peds.forEach((p) => vis(p.root, false));
  Wd.amb1.device.visible = false; Wd.amb2.device.visible = false;
  W.signals.forEach((s) => { s[0].set("r"); s[1].set("r"); s[0].boxOn(false); s[1].boxOn(false); });
  W.xsig.forEach((s) => { s[0].set("g"); s[1].set("g"); });
  W.barrier.visible = false;
  ringsAt(Wd.rings1, f, false); ringsAt(Wd.ringsSig, f, false);
  Wd.links.forEach((l) => l.update(f, false)); Wd.bridge.update(f, false);
  Wd.pathA.g.visible = Wd.pathB.g.visible = Wd.xMark.visible = false;
  flashBar(Wd.amb1, fc); flashBar(Wd.amb2, fc + 3);
  const S0 = STOP(0), S1 = STOP(1);
  const queueAt = (j: number, shift = 0, side = 0) => { // bus at stop line j, auto + 2 cars behind
    const s = STOP(j);
    put(Wd.bus, -LANE, s + 4 - shift, HEAD_S); put(Wd.auto, -LANE - side * 1.1, s + 10.2, HEAD_S); put(Wd.carA, -LANE - side * 1.0, s + 14.8, HEAD_S); put(Wd.carB, -LANE - side * 1.0, s + 20.2, HEAD_S);
  };
  const jamAt = (j: number, n = 10, drain = 0) => { // downstream queue beyond junction j (our lane), drains away with `drain` metres
    for (let i = 0; i < n; i++) { const o = Wd.jam[i]; const z = JZ[j] - ROAD_W / 2 - 3.5 - i * 5.0 - drain * (1 + i * 0.04); put(o, -LANE + 0.15 * Math.sin(i * 2.3), z, HEAD_S); if (z < JZ[j] - 70) o.visible = false; }
  };
  const crossFlow = (j: number, on: boolean, speed = 9) => { Wd.cross.forEach((o, i) => { if (!on) return; const dir = i % 2 ? 1 : -1; const x = ((t * speed + i * 17) % 60) - 30; put(o, dir * x, JZ[j] + (dir > 0 ? -LANE : LANE), dir > 0 ? HEAD_E : HEAD_W); }); };
  const kaiAt = (x: number, z: number, yaw: number, pose: Pose, expr: string, s = 2.6): KaiSpec => ({ at: [x, 0.2, z], yaw, s, pose, expr });
  let cam: CamPose = { pos: [-6, 12, S0 + 30], look: [0, 0, S0], fov: 42 };
  let kai = kaiAt(-6.2, S0 + 16, 0.5, GESTURES.point, "focused");
  const o = sc.opt ?? {};

  switch (sc.act) {
    case "hook": case "mirror": {
      queueAt(0);
      const az = lerp(S0 + 46, S0 + 27, ss(t / Math.max(1, T * 0.85)));
      put(Wd.amb1.root, -LANE, az, HEAD_S);
      const g = o.green ?? 1e9; W.signals[0][0].set(u >= g ? "g" : "r"); W.xsig[0].forEach((s) => s.set(u >= g - 6 ? (u >= g - 3 ? "r" : "a") : "g"));
      crossFlow(0, u < (o.green ?? 1e9) - 6);
      cam = glide({ pos: [1.4, 3.0, S0 + 52], look: [-1.2, 2.2, S0 + 6], fov: 44 }, { pos: [1.0, 4.4, S0 + 46], look: [-1.2, 2.4, S0 + 2], fov: 42 }, t / T);
      kai = kaiAt(4.4, S0 + 42, -0.35, u < 30 ? mix(GESTURES.point, { armR: [1.2, 0.5, 0.1] as V3, headYaw: 0.9 }) : mix(GESTURES.think), u < 30 ? "shock" : "focused", 1.8);
      break;
    }
    case "queue": {
      const go = ss((t - 0.3) / 2.2);
      put(Wd.bus, -LANE, S0 + 4 - go * 22, HEAD_S);
      const side = ss((t - 0.6) / 1.0);
      put(Wd.auto, -LANE - side * 1.5, S0 + 10.2 - go * 3, HEAD_S); put(Wd.carA, -LANE - side * 1.4, S0 + 14.8 - go * 3, HEAD_S); put(Wd.carB, -LANE - side * 1.4, S0 + 20.2 - go * 2, HEAD_S);
      const az = lerp(S0 + 34, S0 - 6, ss((t - 0.8) / (T - 0.8)));
      put(Wd.amb1.root, -LANE + 0.9 * side, az, HEAD_S);
      W.signals[0][0].set("g"); W.xsig[0].forEach((s) => s.set("r"));
      cam = glide({ pos: [3, 15, S0 + 36], look: [-1.5, 0, S0 + 6], fov: 42 }, { pos: [2.5, 16, S0 + 28], look: [-1.5, 0, S0 - 4], fov: 42 }, t / T);
      kai = kaiAt(4.6, S0 + 12, -0.45, side > 0.5 ? mix(GESTURES.cheer) : mix(GESTURES.point, { armR: [1.3, 0.4, 0.1] as V3 }), side > 0.5 ? "grin" : "focused", 2.6);
      break;
    }
    case "trial": case "detect": {
      const az = lerp(S0 + 26, S0 - 30, ss(t / T));
      put(Wd.amb1.root, -LANE, az, HEAD_S); Wd.amb1.device.visible = true;
      Wd.rings1.g.position.set(-LANE + 0.55, 3.3, az + 1.9); ringsAt(Wd.rings1, f, true, sc.act === "detect" ? 10 : 6);
      const talk = az < S0 + 26 || sc.act === "detect";
      W.signals[0][0].boxOn(talk); W.signals[0][0].set(talk && t > 1.2 ? "g" : "r"); W.xsig[0].forEach((s) => s.set(talk && t > 1.0 ? "r" : "g"));
      crossFlow(0, !(talk && t > 0.9));
      Wd.ringsSig.g.position.set(-ROAD_W / 2 - 0.6, 2.2, S0 + 0.6); ringsAt(Wd.ringsSig, f + 10, talk, 2.5);
      cam = glide({ pos: [7, 11, S0 + 27], look: [-1.5, 1.5, S0 + 2], fov: 42 }, { pos: [6, 10, S0 + 21], look: [-1.5, 1.8, S0 - 1], fov: 42 }, t / T);
      kai = kaiAt(5.0, S0 + 13, -0.5, mix(GESTURES.point, { armR: [1.4, 0.3, 0.1] as V3, headYaw: -0.4 }), "focused", 2.2);
      break;
    }
    case "saved": {
      const az = lerp(S0 + 14, JZ[0] - 24, ss(t / T));
      put(Wd.amb1.root, -LANE, az, HEAD_S); Wd.amb1.device.visible = true;
      W.signals[0][0].set("g"); W.signals[0][0].boxOn(true); W.xsig[0].forEach((s) => s.set("r"));
      for (let i = 0; i < 2; i++) put(Wd.cross[i], i ? 8 : -8, JZ[0] + (i ? -LANE : LANE), i ? HEAD_W : HEAD_E);
      cam = glide({ pos: [0.5, 26, JZ[0] + 14], look: [0, 0, JZ[0] - 2], fov: 44 }, { pos: [0.5, 22, JZ[0] + 10], look: [0, 0, JZ[0] - 4], fov: 44 }, t / T);
      kai = kaiAt(-4.6, JZ[0] + 4, 0.3, mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6)) }), "victory", 2.4);
      break;
    }
    case "jam": {
      const j = o.j ?? 1, s = STOP(j);
      queueAt(j, ss((t - (o.inch ?? 0.6)) / 0.5) * 1.2);
      jamAt(j, 11, 0);
      W.signals[j][0].set("g"); W.xsig[j].forEach((x) => x.set("r"));
      const reveal = o.reveal ?? 0;
      const c0: CamPose = { pos: [-2.6, 4.3, s + 21], look: [-1.5, 2.6, s + 2], fov: 42 };
      const c1: CamPose = { pos: [-9, 16, s + 22], look: [-1, 0, JZ[j] - 14], fov: 46 };
      cam = reveal > 0 ? (u < reveal ? glide(c0, { ...c0, pos: [-2.4, 4.5, s + 19] }, u / reveal) : glide(c1, { ...c1, pos: [-8.5, 18, s + 18] }, (u - reveal) / (d - reveal))) : glide(c1, { ...c1, pos: [-8.5, 18, s + 18] }, t / T);
      kai = kaiAt(-4.8, s + 1, 0.5, mix(GESTURES.shrug), u > (reveal || 0) ? "nervous" : "shock", 2.4);
      break;
    }
    case "link": case "corridor": {
      queueAt(0); W.signals.forEach((s) => s[0].boxOn(true));
      const grow = ss(t / 1.2);
      Wd.links.forEach((l, i) => l.update(f, true, clamp(grow * 2 - i)));
      const az = lerp(S0 + 90, S0 + 40, ss(t / T)); put(Wd.amb1.root, -LANE, az, HEAD_S); Wd.amb1.device.visible = true;
      Wd.rings1.g.position.set(-LANE + 0.55, 3.3, az + 1.9); ringsAt(Wd.rings1, f, true, 8);
      jamAt(1, 7, 0);
      cam = glide({ pos: [-26, 42, S0 + 60], look: [0, 0, JZ[1] - 5], fov: 40 }, { pos: [-24, 46, S0 + 50], look: [0, 0, JZ[1] - 15], fov: 40 }, t / T);
      kai = kaiAt(-9, S0 + 40, 0.7, mix(GESTURES.point, { armR: [1.6, 0.2, 0.1] as V3, headYaw: 0.4 }), "grin", 5.0);
      break;
    }
    case "clear": case "plan": {
      const j = o.j ?? 1, s = STOP(j);
      const drain = ss(t / (T * 0.45)) * 60;
      jamAt(j, 10, drain);
      queueAt(j, ss((t - T * 0.62) / (T * 0.38)) * 26);
      // pedestrians cross the zebra before the bus gets green
      Wd.peds.forEach((p, i) => { const pu = clamp((t - 0.2 - i * 0.25) / (T * 0.5)); p.root.visible = pu < 1; p.root.position.set(lerp(-5.5, 5.5, pu), 0.06, s + 1.7 + i * 0.5); p.root.rotation.y = Math.PI / 2; p.root.scale.setScalar(1.15); p.pose(mix(walk(t * 3.2 + i), { expr: "smile" as never, blink: blinkAt(fc, i + 4) })); });
      W.signals[j][0].set(t > T * 0.6 ? "g" : "r"); W.signals[j][0].boxOn(true);
      W.xsig[j].forEach((x) => x.set(t > T * 0.6 ? "r" : "g"));
      put(Wd.amb1.root, -LANE, s + 60 - 25 * ss(t / T), HEAD_S); Wd.amb1.device.visible = true;
      cam = glide({ pos: [-10, 14, s + 22], look: [-0.5, 0, JZ[j] - 6], fov: 44 }, { pos: [-9, 15, s + 18], look: [-0.5, 0, JZ[j] - 10], fov: 44 }, t / T);
      kai = kaiAt(-5.0, s + 0.5, 0.5, t < T * 0.6 ? mix(GESTURES.point, { armR: [1.3, 0.4, 0.1] as V3, headYaw: 0.3 }) : mix(GESTURES.cheer), t < T * 0.6 ? "focused" : "victory", 2.4);
      break;
    }
    case "second": case "two": case "turn": case "first": {
      const j = o.j ?? 1, jz = JZ[j];
      let z1 = jz + 30, z2 = jz - 34, x1 = -LANE, yaw1 = HEAD_S;
      let s1: "r" | "g" = "r", s2: "r" | "g" = "r";
      if (sc.act === "second") { z1 = lerp(jz + 22, jz + 12, ss(t / T)); z2 = lerp(jz - 36, jz - 17, ss((t - 0.6) / (T - 0.6))); }
      if (sc.act === "two") { const p = ss(t / (T * 0.9)); z1 = lerp(jz + 22, jz - 40, p); z2 = lerp(jz - 26, jz + 36, p); s1 = s2 = "g"; }
      if (sc.act === "turn") {
        z1 = jz + 12; z2 = jz - 16;
        Wd.pathA.g.visible = Wd.pathB.g.visible = t > 0.3;
        Wd.pathA.ds.forEach((dd, i) => { const [x, z] = rightTurn(j, i / 25); dd.position.set(x, 0.08, z); dd.visible = i / 25 <= ss((t - 0.3) / 1.0); });
        Wd.pathB.ds.forEach((dd, i) => { dd.position.set(LANE, 0.08, jz - 14 + i * 1.2); dd.visible = i / 25 <= ss((t - 0.5) / 1.0); });
        Wd.xMark.visible = u >= (o.x ?? 50); Wd.xMark.position.set(LANE - 0.2, 0.15, jz - LANE + 0.2); Wd.xMark.scale.setScalar(Math.max(0.01, easeOutBack((u - (o.x ?? 50)) / 6)));
      }
      if (sc.act === "first") {
        const p2 = ss(t / (T * 0.45)); z2 = lerp(jz - 20, jz + 40, p2); s2 = "g";
        const p1 = ss((t - T * 0.5) / (T * 0.45)); s1 = t > T * 0.5 ? "g" : "r";
        if (p1 <= 0) { z1 = jz + ROAD_W / 2 + 3; } else { const [x, z, yw] = rightTurn(j, p1); x1 = x; z1 = z; yaw1 = yw; }
      }
      put(Wd.amb1.root, x1, z1, yaw1); put(Wd.amb2.root, LANE, z2, HEAD_N);
      W.signals[j][0].set(s1); W.signals[j][1].set(s2); W.xsig[j].forEach((x) => x.set("r"));
      const hi: CamPose = { pos: [-12, 24, jz + 24], look: [0, 0, jz - 2], fov: 44 };
      cam = glide(hi, { ...hi, pos: [-11, 22, jz + 20] }, t / T);
      kai = kaiAt(-5.2, jz + 5, 0.5, sc.act === "turn" ? mix(GESTURES.shrug) : sc.act === "two" ? mix(GESTURES.cheer) : mix(GESTURES.point, { armR: [1.3, 0.5, 0.1] as V3 }), sc.act === "turn" ? "nervous" : sc.act === "two" ? "grin" : "focused", 2.6);
      break;
    }
    case "closed": {
      const j = o.j ?? 1;
      queueAt(j); W.barrier.visible = true; W.barrier.position.set(-LANE, 0, JZ[j] - ROAD_W / 2 - 3);
      put(Wd.amb1.root, -LANE, STOP(j) + 40 - 10 * ss(t / T), HEAD_S);
      cam = glide({ pos: [-9, 13, STOP(j) + 26], look: [-0.5, 0, JZ[j] - 4], fov: 44 }, { pos: [-8, 12, STOP(j) + 20], look: [-0.5, 0, JZ[j] - 4], fov: 44 }, t / T);
      kai = kaiAt(-6.8, STOP(j) + 9, 0.6, mix(GESTURES.think), "nervous", 2.4);
      break;
    }
    case "reroute": {
      const j = 2, jz = JZ[j];
      // the ambulance leaves the corridor at J2's side road; the green held for it is cancelled after a timeout
      const p = ss(t / (T * 0.5));
      const [x, z, yw] = rightTurn(1, p); put(Wd.amb1.root, x, z, yw);
      const timeout = T * 0.65;
      W.signals[j][0].set(t < timeout ? "g" : "r"); W.signals[j][0].boxOn(t < timeout);
      W.xsig[j].forEach((s) => s.set(t < timeout ? "r" : "g"));
      crossFlow(j, t >= timeout, 7);
      if (t < timeout) for (let i = 0; i < 2; i++) put(Wd.cross[i], i ? 9 : -9, jz + (i ? -LANE : LANE), i ? HEAD_W : HEAD_E);
      cam = glide({ pos: [-16, 30, JZ[1] + 18], look: [0, 0, lerp(JZ[1], jz, 0.5)], fov: 44 }, { pos: [-14, 28, JZ[1] + 6], look: [0, 0, jz + 4], fov: 44 }, t / T);
      kai = kaiAt(-7.5, JZ[1] - 8, 0.6, t < timeout ? mix(GESTURES.think) : mix(GESTURES.point, { armR: [1.3, 0.5, 0.1] as V3 }), t < timeout ? "nervous" : "grin", 2.6);
      break;
    }
    case "pilot": case "measure": {
      W.signals.forEach((s) => { s[0].boxOn(true); s[0].set(t % 4 < 2 ? "g" : "r"); });
      Wd.links.forEach((l) => l.update(f, true, 1));
      const az = lerp(S0 + 30, HOSP_Z + 2, ss(t / T)); put(Wd.amb1.root, -LANE, az, HEAD_S); Wd.amb1.device.visible = true;
      crossFlow(1, true, 6);
      cam = glide({ pos: [-30, 55, JZ[0] + 30], look: [0, 0, JZ[1] - 20], fov: 42 }, { pos: [-26, 50, JZ[0] + 10], look: [0, 0, JZ[1] - 30], fov: 42 }, t / T);
      kai = kaiAt(-10, JZ[0] + 14, 0.7, mix(GESTURES.point, { armR: [1.6, 0.2, 0.1] as V3 }), "grin", 6.0);
      break;
    }
    case "outro": {
      put(Wd.sBus, -3.2, -3, -0.5); put(Wd.sAmb.root, 3.4, -2.2, 0.5); flashBar(Wd.sAmb, fc);
      cam = glide({ pos: [STAGE_X, 3.6, 17], look: [STAGE_X, 2.2, -2], fov: 42 }, { pos: [STAGE_X, 3.3, 14.5], look: [STAGE_X, 2.2, -2], fov: 42 }, t / T);
      kai = kaiAt(STAGE_X, 1.6, 0, mix(GESTURES.cheer, { bob: 0.06 * Math.abs(Math.sin(t * 6)) }), "laugh", 2.2);
      return { cam, kai, stage: true };
    }
  }
  return { cam, kai };
}

const Inner: React.FC<{ S: Script; f: number }> = ({ S, f }) => {
  const { camera, scene } = useThree();
  const Wd = useWorld();
  const { fx, composer } = useThemeFx();
  const { sc, u, d } = sceneAt(S, f);
  const r = act(Wd, sc, u, d, f);
  Wd.W.root.visible = !r.stage; Wd.stage.visible = Wd.burst.root.visible = !!r.stage;
  [Wd.bus, Wd.auto, Wd.carA, Wd.carB, Wd.amb1.root, Wd.amb2.root].forEach((o) => { if (r.stage) o.visible = false; });
  const th = S.thumb; if (th?.kai) r.kai = { ...r.kai, at: th.kai, yaw: th.kaiYaw ?? r.kai.yaw, s: th.kaiS ?? r.kai.s, expr: th.kaiExpr ?? r.kai.expr, pose: mix(GESTURES.point, { armR: [1.3, 0.6, 0.1] as V3, headYaw: 0.2 }) };
  const k = r.kai, fc = on2s(f);
  Wd.kai.root.position.set(...k.at); Wd.kai.root.rotation.set(0, k.yaw, 0); Wd.kai.root.scale.setScalar(k.s);
  Wd.kai.pose(mix(idle(fc / 30, 1), k.pose, { expr: k.expr as never, blink: blinkAt(fc, 1), wind: (fc / 30) * 5 }));
  const kk = kick(f, sc.a, 0.05);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(r.cam.pos[0], r.cam.pos[1] + kk, r.cam.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(...r.cam.look);
  cam.rotateZ(sc.beat === "conflict" ? -0.035 : sc.beat === "hook" ? 0.03 : 0);
  cam.fov = r.cam.fov; cam.near = 0.3; cam.far = 900; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  camera.layers.enable(NOINK);
  applyBeatTone(scene, sc.beat);
  if (!r.stage) scene.background = new THREE.Color(sc.beat === "conflict" ? C.night : sc.beat === "hook" ? "#e8505d" : sc.beat === "turn" ? "#6fa0d8" : sc.beat === "payoff" ? C.yellow : "#bfe0f2");
  aimSun(Wd.sun, r.cam.look, [0.5, 0.9, 0.7], r.stage ? 9 : 40);
  Wd.sun.shadow.mapSize.set(4096, 4096);
  fx.print.set("dots", sc.beat === "conflict" ? 0.62 : 0.5);
  return (<><primitive object={Wd.root} dispose={null} />{composer}</>);
};

// ---------------------------------------------------------------- 2D layer
const MlCard: React.FC<{ x: number; y: number; text: string; size: number; bg: string; color: string; rot: number; t: number; maxW: number }> = ({ x, y, text, size, bg, color, rot, t, maxW }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${easeOutBack(t)})`, background: bg, color,
    border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, padding: "14px 30px 4px", fontFamily: FONT_ML, fontWeight: 800, fontSize: size, lineHeight: 1.12,
    whiteSpace: "pre-wrap", textAlign: "center", maxWidth: maxW }}>{text}</div>
);
const MlCaptions: React.FC<{ f: number; groups: CapGroup[]; y: number; size: number; hidden?: boolean; maxW: number; cx: number }> = ({ f, groups, y, size, hidden, maxW, cx }) => {
  if (hidden) return null;
  const g = groups.find((q) => f >= q.s && f < q.e);
  if (!g) return null;
  const pop = easeOutBack((on2s(f) - g.s) / 6);
  const cur = g.words.findIndex((x) => f >= x.s && f < x.e + 2);
  return (
    <div style={{ position: "absolute", left: cx - maxW / 2, width: maxW, top: y, display: "flex", justifyContent: "center" }}>
      <div style={{ background: C.paper, border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, padding: "14px 28px 2px", transform: `scale(${0.6 + 0.4 * pop}) rotate(${g.s % 2 ? -1.2 : 1.2}deg)`,
        textAlign: "center", fontFamily: FONT_ML, fontWeight: 800, fontSize: size, lineHeight: 1.18, color: C.ink }}>
        {g.words.map((w, i) => (<span key={i} style={{ color: f >= w.s ? (i === cur ? C.red : C.ink) : "rgba(18,18,18,0.35)" }}>{w.w}{i < g.words.length - 1 ? " " : ""}</span>))}
      </div>
    </div>
  );
};
/** draws a 1080x1920 design-space overlay into any frame size (portrait: 1:1, landscape: fitted at the right) */
const Design: React.FC<{ W: number; H: number; children: React.ReactNode; anchor?: "right" | "center" }> = ({ W, H, children, anchor = "center" }) => {
  if (W === 1080 && H === 1920) return <>{children}</>;
  const k = H / 1920, w = 1080 * k, left = anchor === "right" ? W - w : (W - w) / 2;
  return <div style={{ position: "absolute", left, top: 0, width: 1080, height: 1920, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>;
};
const SmashTr: React.FC<{ f: number; at: number; text: string; W: number; H: number }> = ({ f, at, text, W, H }) => {
  const p0 = at - 8;
  if (f < p0 || f > at + 9) return null;
  let w: number, yellow = 0;
  if (f <= at) { const q = (f - p0) / 8; w = lerp(200, 5200, q * q); yellow = clamp((f - (at - 3)) / 2); }
  else { const q = (f - at) / 9; w = lerp(2600, 0, Math.sqrt(q)); yellow = clamp(1 - (f - at) / 3); }
  return (<>{yellow > 0 && <AbsoluteFill style={{ background: C.yellow, opacity: yellow }} />}<Design W={W} H={H}><SfxBurst text={text} x={540} y={900} width={w} rot={-8 + (f - p0) * 0.6} /></Design></>);
};
const SplashTr: React.FC<{ f: number; at: number; W: number; H: number }> = ({ f, at, W, H }) => {
  if (f < at - 16 || f > at + 14) return null;
  if (W === 1080) return <InkySplash f={f} at={at} />;
  // landscape: flood the full frame in ink, Inky drawn in the centred design box
  const flood = clamp((f - (at - 8)) / 6), drain = clamp((f - (at + 5)) / 9);
  return (<><AbsoluteFill style={{ background: C.ink, opacity: flood * (1 - drain), clipPath: drain > 0 ? `inset(${drain * 100}% 0 0 0)` : undefined }} /><Design W={W} H={H}><InkySplash f={f} at={at} /></Design></>);
};

const ThumbText: React.FC<{ th: Thumb; W: number; H: number }> = ({ th, W, H }) => {
  const land = W > H;
  return (<div style={{ position: "absolute", left: 0, right: 0, top: land ? 40 : 150, display: "flex", flexDirection: "column", alignItems: land ? "flex-start" : "center", paddingLeft: land ? 60 : 0, gap: land ? 18 : 30 }}>
    <div style={{ background: C.yellow, color: C.ink, border: `10px solid ${C.ink}`, boxShadow: `16px 16px 0 ${C.ink}`, padding: land ? "20px 44px 4px" : "26px 44px 6px", fontFamily: FONT_ML, fontWeight: 800,
      fontSize: land ? 120 : 150, lineHeight: 1.08, whiteSpace: "pre", textAlign: land ? "left" : "center", transform: "rotate(-3deg)" }}>{th.title}</div>
    {th.sub && <div style={{ background: C.red, color: C.paper, border: `8px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, padding: "12px 34px 0", fontFamily: FONT_ML, fontWeight: 800,
      fontSize: land ? 72 : 76, lineHeight: 1.15, whiteSpace: "pre", textAlign: "center", transform: "rotate(2deg)" }}>{th.sub}</div>}
  </div>);
};

export const AmbVideo: React.FC<{ S: Script }> = ({ S }) => {
  useThemeFonts(); useMlFont();
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const land = W > H;
  const { sc, u } = sceneAt(S, f);
  const cards = (sc.cards ?? []).filter((c) => u >= c.at);
  const card = cards[cards.length - 1];
  const nearTr = S.scenes.some((s) => s.tr && s.tr !== "cut" && f >= s.a - 8 && f < s.a + 6);
  const cardY = land ? 150 : 250, capY = land ? H - 250 : 1290;
  return (
    <AbsoluteFill style={{ background: BEAT_BG[sc.beat] }}>
      <ThreeCanvas width={W} height={H} shadows gl={{ antialias: false, stencil: false, toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.3, far: 900 }}>
        <Inner S={S} f={f} />
      </ThreeCanvas>
      {S.thumb && <ThumbText th={S.thumb} W={W} H={H} />}
      {!S.thumb && card && <MlCard x={land ? W / 2 : 540} y={cardY} text={card.text} size={card.big ? (land ? 92 : 104) : (land ? 70 : 82)} bg={card.bg ?? (sc.beat === "payoff" ? C.red : sc.beat === "hook" ? C.yellow : C.paper)}
        color={card.color ?? (sc.beat === "payoff" ? C.paper : C.ink)} rot={(sc.a + card.at) % 2 ? 3 : -3} t={(u - card.at) / 7} maxW={land ? 1300 : 960} />}
      {sc.pop && u >= sc.pop.at && u < sc.pop.at + 24 && <Design W={W} H={H}><SfxBurst text={sc.pop.text} x={760} y={640} width={560 * easeOutBack((u - sc.pop.at) / 6) * (1 - clamp((u - sc.pop.at - 19) / 5))} rot={-8 + (u - sc.pop.at) * 0.3} /></Design>}
      <Design W={W} H={H} anchor="right"><Inky f={f} x={land ? 880 : 900} y={land ? 1820 : 1850} size={land ? 300 : 240} mood={sc.beat === "conflict" || sc.beat === "hook" ? "worried" : sc.beat === "payoff" ? "happy" : "wow"} /></Design>
      {!S.thumb && <MlCaptions f={f} groups={S.caps} y={capY} size={land ? 64 : 70} hidden={nearTr} maxW={land ? 1500 : 940} cx={W / 2} />}
      {S.scenes.map((s, i) => s.tr === "splash" ? <SplashTr key={i} f={f} at={s.a} W={W} H={H} /> : s.tr === "smash" ? <SmashTr key={i} f={f} at={s.a} text={s.sfx ?? "!"} W={W} H={H} /> : null)}
      {!S.thumb && S.label && <div style={{ position: "absolute", left: land ? 40 : 36, top: land ? 30 : 40, fontFamily: "Bangers, Impact, sans-serif", fontSize: land ? 40 : 44, color: C.ink, background: C.paper, border: `4px solid ${C.ink}`, padding: "4px 14px 0", letterSpacing: "0.04em" }}>{S.label}</div>}
      {S.audio ? <Audio src={staticFile(S.audio)} /> : null}
    </AbsoluteFill>
  );
};

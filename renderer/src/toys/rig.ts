// Chunky 3D vinyl-toy characters, built in code from primitives (no Blender): a big round head (~2.6 head-heights
// total), pill torso, stubby capsule limbs, mitten hands, rounded boots, visible toy joints. Every material goes
// through the world's two-tone shader (shade.ts twoTone) so toys are lit, shadowed and inked exactly like the world.
// Units are metres, origin between the feet, facing +z. Pose is applied with ToyRig.pose(p) (pure data, see pose.ts).
import * as THREE from "three";
import { twoTone } from "../videos/bridge/shade";
import type { Outfit } from "../videos/bridge/toon";
import { faceTexture, FaceExpr, FaceStyle } from "./face";
import { NOINK } from "../videos/bridge/ink";

export type Pose = {
  bob?: number; lean?: number; yawBody?: number;          // body: vertical bob (m), forward lean (rad), twist (rad)
  legL?: number; legR?: number; kneeL?: number; kneeR?: number;   // hip swing (rad, + = forward), foot lift (m)
  armL?: [number, number, number]; armR?: [number, number, number]; // [swing fwd, raise sideways, elbow bend] (rad)
  headYaw?: number; headTilt?: number; headNod?: number;
  sit?: number;                                           // 0..1: legs forward, hips down
  expr?: FaceExpr; blink?: number;
  wind?: number;                                          // scarf tail flutter phase (rad)
};
/** toy outfit = card Outfit + theme extras: goggles (lens colour), scarf (colour), face style */
export type ToyOutfit = Outfit & { goggles?: string; scarf?: string; face?: FaceStyle };

// vinyl skin tones: warmer/more saturated than the card skins so they survive the two-tone shade
const SKIN_TOY: Record<string, string> = { "#ffe2c2": "#ffd2a6", "#f5c9a0": "#f2b98a", "#ecd0b6": "#e8bc96", "#c99067": "#c0845a" };

const SKIN_NOSE = (c: string) => { const n = parseInt(c.slice(1), 16), f = (v: number) => Math.round(v * 0.93).toString(16).padStart(2, "0"); return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`; };

// ---------------- proportions (adult) ----------------
const R = 0.33;                 // head radius
const NECK_Y = 1.11, HEAD_C = NECK_Y + R * 0.93;
const TORSO_R = 0.26, TORSO_L = 0.22, TORSO_Y = 0.78;
const HIP_Y = 0.46, HIP_X = 0.12, LEG_R = 0.105, LEG_L = 0.2;
const SH_Y = 1.0, SH_X = 0.3, UARM_R = 0.08, UARM_L = 0.13, FARM_R = 0.074, FARM_L = 0.09, HAND_R = 0.095;

// ---------------- shared geometry ----------------
const G = {
  head: new THREE.SphereGeometry(R, 40, 28),
  face: new THREE.SphereGeometry(R * 1.004, 40, 28, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.8, 1.6),
  torso: new THREE.CapsuleGeometry(TORSO_R, TORSO_L, 10, 28),
  leg: new THREE.CapsuleGeometry(LEG_R, LEG_L, 8, 18),
  boot: new THREE.SphereGeometry(1, 24, 16),
  uarm: new THREE.CapsuleGeometry(UARM_R, UARM_L, 8, 16),
  farm: new THREE.CapsuleGeometry(FARM_R, FARM_L, 8, 16),
  hand: new THREE.SphereGeometry(HAND_R, 20, 14),
  joint: new THREE.TorusGeometry(0.1, 0.022, 8, 24),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
  cone: new THREE.CylinderGeometry(0.6, 1, 1, 32, 1, true),
  ball: new THREE.SphereGeometry(1, 16, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  cap: new THREE.SphereGeometry(R * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
  hair: new THREE.SphereGeometry(R * 1.05, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42),
};

// ---------------- materials (vinyl: satin spec, world two-tone light) ----------------
const mats = new Map<string, THREE.MeshPhongMaterial>();
export function vinyl(color: string, shiny = 38) {
  const k = color + "|" + shiny;
  let m = mats.get(k);
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial({ color, shininess: shiny, specular: new THREE.Color("#3a3a3a") }), 0.6);
    mats.set(k, m);
  }
  return m;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o);
  return o;
};

export class ToyRig {
  root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private faceMat: THREE.MeshPhongMaterial;
  private legs: THREE.Group[] = [];
  private feet: THREE.Object3D[] = [];
  private arms: { sh: THREE.Group; el: THREE.Group }[] = [];
  private o: ToyOutfit;
  private tail?: THREE.Group;
  private scaleK: number;

  constructor(o: ToyOutfit) {
    this.o = o;
    const kid = o.build === "kid", stout = o.build === "stout";
    this.scaleK = kid ? 0.66 : 1;
    const skin = SKIN_TOY[o.skin ?? "#ffe2c2"] ?? o.skin ?? "#ffd6b0";
    this.root.add(this.body);
    this.root.scale.setScalar(this.scaleK);

    // torso (+ hips merged), stout = wider
    const torso = mesh(G.torso, vinyl(o.dress ?? o.jacket), this.body);
    torso.position.y = TORSO_Y; torso.scale.set(stout ? 1.18 : 1.02, 1, stout ? 1.0 : 0.86);
    if (o.dress) { const sk = mesh(G.cone, vinyl(o.dress), this.body); sk.position.y = 0.5; sk.scale.set(0.34, 0.42, 0.3); }
    const front = TORSO_R * (stout ? 1.0 : 0.86) + 0.004;
    if (o.belt) { // waist belt + buckle (a toy-friendly band instead of flat cross-belts)
      const b = mesh(G.cyl, vinyl(o.belt, 20), this.body); b.position.y = TORSO_Y - 0.2; b.scale.set(TORSO_R * 1.03, 0.07, front - 0.002);
      const k = mesh(G.box, vinyl("#d9b45a", 90), this.body); k.position.set(0, TORSO_Y - 0.2, front + 0.004); k.scale.set(0.09, 0.075, 0.02);
    }
    if (o.sash) { const b = mesh(G.box, vinyl(o.sash, 20), this.body); b.position.set(0, TORSO_Y, front - 0.03); b.scale.set(0.09, 0.66, 0.06); b.rotation.z = 0.7; }
    if (o.buttons) for (let i = 0; i < 3; i++) {
      const b = mesh(G.ball, vinyl(o.buttons, 80), this.body); b.position.set(0, TORSO_Y + 0.17 - i * 0.14, front + 0.005); b.scale.setScalar(0.024);
    }
    // neck joint ring (toy seam)
    const ring = mesh(G.joint, vinyl(o.jacket), this.body); ring.position.y = NECK_Y + 0.01; ring.rotation.x = Math.PI / 2; ring.scale.setScalar(0.9);

    // head
    this.head.position.y = NECK_Y; this.body.add(this.head);
    const hd = mesh(G.head, vinyl(skin, 30), this.head); hd.position.y = HEAD_C - NECK_Y; hd.scale.set(1, 0.96, 0.94);
    const nose = mesh(G.ball, vinyl(SKIN_NOSE(skin), 30), this.head); nose.position.set(0, HEAD_C - NECK_Y - R * 0.1, R * 0.95); nose.scale.set(0.034, 0.028, 0.03);
    this.faceMat = twoTone(new THREE.MeshPhongMaterial({ transparent: true, alphaTest: 0.5, shininess: 30, specular: new THREE.Color("#2a2a2a"),
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.6);
    const face = new THREE.Mesh(G.face, this.faceMat); face.position.copy(hd.position); face.scale.copy(hd.scale); this.head.add(face);
    this.hat(o, HEAD_C - NECK_Y);
    if (o.goggles) { // Kai: goggles pushed up on the forehead, ink strap round the head, yellow lenses
      const hy = HEAD_C - NECK_Y;
      const strap = mesh(G.joint, vinyl("#121212", 20), this.head); strap.position.y = hy + R * 0.42; strap.rotation.x = Math.PI / 2 - 0.12;
      strap.scale.set(R * 9.4, R * 9.4, 2.2);
      for (const sx of [-1, 1]) {
        const dir = new THREE.Vector3(sx * 0.36, 0.5, 0.79).normalize();
        const g = new THREE.Group(); g.position.copy(dir.clone().multiplyScalar(R * 1.02)).add(new THREE.Vector3(0, hy, 0));
        g.lookAt(dir.clone().multiplyScalar(5).add(g.position)); this.head.add(g);
        const lensM = mesh(G.cyl, vinyl(o.goggles, 120), g); lensM.rotation.x = Math.PI / 2; lensM.scale.set(0.1, 0.07, 0.1); lensM.position.z = 0.02;
        const rimM = mesh(G.joint, vinyl("#121212", 40), g); rimM.scale.set(1.08, 1.08, 1.6); rimM.position.z = 0.055;
        const glint = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: "#ffffff" })); glint.scale.set(0.045, 0.014, 0.004);
        glint.position.set(-0.03, 0.03, 0.058); glint.rotation.z = 0.6; glint.layers.set(NOINK); g.add(glint);
      }
    }
    if (o.scarf) { // red scarf: neck roll + a tail over the right shoulder that flutters with pose.wind
      const roll = mesh(G.joint, vinyl(o.scarf, 25), this.body); roll.position.y = NECK_Y - 0.01; roll.rotation.x = Math.PI / 2; roll.scale.set(1.5, 1.5, 2.6);
      this.tail = new THREE.Group(); this.tail.position.set(0.12, NECK_Y - 0.02, -0.2); this.body.add(this.tail);
      const a = mesh(G.box, vinyl(o.scarf, 25), this.tail); a.scale.set(0.12, 0.26, 0.05); a.position.y = -0.12;
      const b = mesh(G.box, vinyl(o.scarf, 25), this.tail); b.scale.set(0.11, 0.2, 0.05); b.position.set(0.02, -0.32, -0.03); b.rotation.x = 0.3;
    }

    // legs (pivot at hip) + boots
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * HIP_X * (stout ? 1.15 : 1), HIP_Y, 0); this.body.add(hip);
      const leg = mesh(G.leg, vinyl(o.pants), hip); leg.position.y = -(LEG_L / 2 + LEG_R) + 0.02;
      const boot = mesh(G.boot, vinyl(o.boots, 55), hip); boot.position.set(0, -(LEG_L + LEG_R * 2) + 0.07, 0.045); boot.scale.set(0.125, 0.08, 0.175);
      this.legs.push(hip); this.feet.push(boot);
    }
    // arms (pivot at shoulder, elbow pivot) + mittens
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * SH_X * (stout ? 1.12 : 1), SH_Y, 0); this.body.add(sh);
      const ball = mesh(G.ball, vinyl(o.jacket), sh); ball.scale.setScalar(UARM_R * 1.15);
      const up = mesh(G.uarm, vinyl(o.jacket), sh); up.position.y = -(UARM_L / 2 + UARM_R) + 0.03;
      const el = new THREE.Group(); el.position.y = -(UARM_L + UARM_R * 2) + 0.06; sh.add(el);
      const fa = mesh(G.farm, vinyl(o.jacket), el); fa.position.y = -(FARM_L / 2 + FARM_R) + 0.02;
      const hand = mesh(G.hand, vinyl(skin, 30), el); hand.position.y = -(FARM_L + FARM_R * 2) + 0.0; hand.scale.set(1, 1.05, 0.9);
      if (s === 1 && o.rifle) {
        const rifle = new THREE.Group(); rifle.position.copy(hand.position); el.add(rifle);
        const stock = mesh(G.box, vinyl("#8a5a34", 25), rifle); stock.scale.set(0.05, 0.42, 0.07); stock.position.set(0, 0.06, 0.07);
        const barrel = mesh(G.cyl, vinyl("#4a4e58", 70), rifle); barrel.scale.set(0.018, 0.62, 0.018); barrel.position.set(0, 0.56, 0.07);
      }
      if (s === -1 && o.sword) {
        const sw = mesh(G.box, vinyl("#d8dce4", 90), el); sw.scale.set(0.03, 0.55, 0.015); sw.position.set(0, -0.35, 0.05);
      }
      this.arms.push({ sh, el });
    }
    this.pose({});
  }

  private hat(o: Outfit, hy: number) {
    const top = hy + R * 0.78;
    const H = this.head;
    switch (o.hat) {
      case "shako": case "shako_tall": {
        const tall = o.hat === "shako_tall", h = tall ? 0.4 : 0.3;
        const c = mesh(G.cyl, vinyl("#232838", 25), H); c.position.y = top + h / 2 - 0.04; c.scale.set(R * 0.82, h, R * 0.82);
        const brim = mesh(G.cyl, vinyl("#15171f", 60), H); brim.position.set(0, top - 0.03, 0.09); brim.scale.set(R * 0.78, 0.025, R * 0.72);
        const plume = mesh(G.ball, vinyl(tall ? "#c0353a" : "#2fa35c", 20), H); plume.position.set(0, top + h - 0.01, 0.06); plume.scale.setScalar(0.06);
        const badge = mesh(G.cyl, vinyl(tall ? "#e8c45a" : "#d9dde0", 90), H); badge.rotation.x = Math.PI / 2;
        badge.position.set(0, top + h * 0.45, R * 0.82 + 0.005); badge.scale.set(0.05, 0.01, 0.05);
        if (tall) { const band = mesh(G.cyl, vinyl("#e8c45a", 80), H); band.position.y = top + 0.03; band.scale.set(R * 0.84, 0.04, R * 0.84); }
        break;
      }
      case "cap": {
        const c = mesh(G.cap, vinyl(o.cap ?? "#e2453c", 35), H); c.position.y = hy + 0.02;
        const visor = mesh(G.cyl, vinyl(o.cap ?? "#e2453c", 35), H); visor.position.set(0, hy + 0.07, R * 0.95); visor.scale.set(R * 0.55, 0.025, R * 0.45);
        break;
      }
      case "hair": {
        const c = mesh(G.hair, vinyl(o.hair ?? "#5a3b2a", 45), H); c.position.y = hy + 0.035; c.rotation.x = -0.28;
        break;
      }
      case "tophat": {
        const c = mesh(G.cyl, vinyl("#2a2430", 35), H); c.position.y = top + 0.16; c.scale.set(R * 0.62, 0.34, R * 0.62);
        const brim = mesh(G.cyl, vinyl("#2a2430", 35), H); brim.position.y = top; brim.scale.set(R * 0.95, 0.025, R * 0.95);
        break;
      }
      case "bonnet": {
        const c = mesh(G.cap, vinyl(o.dress ?? "#d9a441", 25), H); c.position.y = hy + 0.01; c.rotation.x = -0.35; c.scale.setScalar(1.06);
        break;
      }
      case "helmet": { // astronaut: glass bubble (no ink, no shadow) + collar ring; backpack on the body
        const glass = new THREE.Mesh(G.ball, new THREE.MeshPhongMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.22, shininess: 120, specular: new THREE.Color("#ffffff"), depthWrite: false }));
        glass.position.y = hy; glass.scale.setScalar(R * 1.32); glass.layers.set(NOINK); glass.renderOrder = 2; H.add(glass);
        const collar = mesh(G.joint, vinyl("#c9ced8", 60), H); collar.position.y = hy - R * 1.05; collar.rotation.x = Math.PI / 2; collar.scale.set(2.3, 2.3, 2.0);
        const pack = mesh(G.box, vinyl("#e9ecf2", 40), this.body); pack.position.set(0, TORSO_Y + 0.08, -0.28); pack.scale.set(0.44, 0.5, 0.2);
        break;
      }
    }
  }

  /** Apply a pose (missing fields = rest). Pure: the same pose always gives the same figure. */
  pose(p: Pose) {
    const sit = p.sit ?? 0;
    this.body.position.y = (p.bob ?? 0) - sit * 0.3;
    this.body.rotation.set(p.lean ?? 0, p.yawBody ?? 0, 0, "YXZ");
    const legSwing = [p.legL ?? 0, p.legR ?? 0], lift = [p.kneeL ?? 0, p.kneeR ?? 0];
    this.legs.forEach((g, i) => {
      g.rotation.x = -(legSwing[i] + sit * 1.45);
      g.position.y = HIP_Y + lift[i];
    });
    const arms = [p.armL ?? [0, 0, 0], p.armR ?? [0, 0, 0]];
    this.arms.forEach(({ sh, el }, i) => {
      const s = i ? 1 : -1, [fwd, side, bend] = arms[i];
      sh.rotation.set(-fwd, 0, s * (0.14 + side), "XZY");
      el.rotation.x = -bend;
    });
    this.head.rotation.set(p.headNod ?? 0, p.headYaw ?? 0, p.headTilt ?? 0, "YXZ");
    if (this.tail) { const w = p.wind ?? 0; this.tail.rotation.set(0.5 + 0.18 * Math.sin(w), 0, 0.35 + 0.12 * Math.sin(w * 1.7 + 1)); }
    const tex = faceTexture(p.expr ?? "smile", p.blink ?? 0, { moustache: this.o.moustache, style: this.o.face });
    if (this.faceMat.map !== tex) { this.faceMat.map = tex; this.faceMat.needsUpdate = true; }
  }
}

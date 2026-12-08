// Theme C reusable props/sets beyond the Hubble ones: living room, meteorite (+ fire trail), the Moon (sphere + crater
// floor), a lunar lander, a tardigrade "water bear" character, a lab gas gun + sand target. Primitives + Canvas2D
// textures, world two-tone shading (shade.ts) so they ink/light like everything else. Units: metres.
import * as THREE from "three";
import { twoTone } from "../videos/bridge/shade";
import { NOINK } from "../videos/bridge/ink";
import { faceTexture, FaceExpr } from "../toys/face";
import { C } from "./c";

const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true) => {
  const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
};
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 28, 18);

const planks = (a: string, b: string) => canvas(512, 512, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 64, 512, 64); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
}, [4, 4]);
const wallpaper = () => canvas(256, 256, (g) => {
  g.fillStyle = C.paper; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#f3dfb4"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256);
  g.fillStyle = C.red; for (const [x, y] of [[13, 40], [77 - 64 + 64, 150], [141, 40], [205, 150]]) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
}, [8, 3]);

// ---------------- living room (1954): couch, console radio, roof/ceiling with a hole ----------------
export type Room = { root: THREE.Group; ceiling: THREE.Mesh; solid: THREE.Mesh; radio: THREE.Group; couch: THREE.Group; dial: THREE.Mesh };
export function buildRoom(): Room {
  const root = new THREE.Group();
  const floor = add(BOX, lam({ map: planks("#e9b35c", "#d99f48") }), root, false); floor.scale.set(16, 0.2, 16); floor.position.y = -0.1;
  const back = add(BOX, lam({ map: wallpaper() }), root, false); back.scale.set(16, 6, 0.3); back.position.set(0, 3, -4.5);
  const side = add(BOX, lam({ color: "#f3dfb4" }), root, false); side.scale.set(0.3, 6, 16); side.position.set(-5, 3, 0);
  const skirt = add(BOX, lam({ color: C.blue }), root, false); skirt.scale.set(16, 0.35, 0.34); skirt.position.set(0, 0.17, -4.45);
  // window with blue sky + frame
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ color: "#7fb2e6" })); win.position.set(-2.6, 2.7, -4.33); root.add(win);
  for (const [w, h, x, y] of [[2.0, 0.12, -2.6, 3.45], [2.0, 0.12, -2.6, 1.95], [0.12, 1.6, -3.6, 2.7], [0.12, 1.6, -1.6, 2.7], [0.08, 1.4, -2.6, 2.7]] as const) {
    const fr = add(BOX, lam({ color: C.paper }), root, false); fr.scale.set(w, h, 0.1); fr.position.set(x, y, -4.3);
  }
  // ceiling with a ragged hole (the meteor's entry)
  const ceilShape = new THREE.Shape(); ceilShape.moveTo(-8, -8); ceilShape.lineTo(8, -8); ceilShape.lineTo(8, 8); ceilShape.lineTo(-8, 8); ceilShape.closePath();
  const h = new THREE.Path(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, r = 0.55 * (0.75 + 0.5 * rnd(i, 3)); i ? h.lineTo(Math.cos(a) * r, Math.sin(a) * r) : h.moveTo(r, 0); }
  ceilShape.holes.push(h);
  const ceiling = add(new THREE.ShapeGeometry(ceilShape), lam({ color: "#f6e8c8", side: THREE.DoubleSide }), root, false);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0.4, 5.2, -1.6);
  const solid = add(new THREE.PlaneGeometry(16, 16), lam({ color: "#f6e8c8", side: THREE.DoubleSide }), root, false);
  solid.rotation.x = Math.PI / 2; solid.position.set(0, 5.2, 0); // swapped with the holed ceiling
  // couch (red, chunky)
  const couch = new THREE.Group(); couch.position.set(0, 0, -3.2); root.add(couch);
  const red = phong({ color: C.red, shininess: 25 });
  const base = add(BOX, red, couch); base.scale.set(3.0, 0.5, 1.1); base.position.y = 0.45;
  const backr = add(BOX, red, couch); backr.scale.set(3.0, 1.0, 0.35); backr.position.set(0, 1.0, -0.4);
  for (const s of [-1, 1]) { const arm = add(BOX, red, couch); arm.scale.set(0.35, 0.8, 1.1); arm.position.set(s * 1.55, 0.6, 0); }
  for (const s of [-1, 1]) { const cu = add(BOX, phong({ color: "#e2384a", shininess: 25 }), couch); cu.scale.set(1.35, 0.22, 0.9); cu.position.set(s * 0.7, 0.8, 0.08); }
  for (const x of [-1.4, 1.4]) for (const z of [-0.4, 0.4]) { const l = add(CYL, lam({ color: C.ink }), couch); l.scale.set(0.06, 0.2, 0.06); l.position.set(x, 0.1, z); }
  const pillow = add(BALL, phong({ color: C.yellow, shininess: 20 }), couch); pillow.scale.set(0.35, 0.22, 0.3); pillow.position.set(-1.15, 1.02, 0.05);
  // console radio (1950s): wood cabinet, cloth grille, yellow dial
  const radio = new THREE.Group(); radio.position.set(2.5, 0, -3.6); root.add(radio);
  const wood = phong({ color: "#a8652c", shininess: 40 });
  const cab = add(BOX, wood, radio); cab.scale.set(1.3, 1.25, 0.6); cab.position.y = 0.75;
  for (const x of [-0.55, 0.55]) { const l = add(BOX, lam({ color: C.ink }), radio); l.scale.set(0.08, 0.15, 0.08); l.position.set(x, 0.07, 0.2); }
  const grille = add(BOX, lam({ color: "#e9cf98" }), radio); grille.scale.set(1.0, 0.6, 0.04); grille.position.set(0, 0.62, 0.31);
  const dial = add(CYL, lam({ color: C.yellow }), radio); dial.rotation.x = Math.PI / 2; dial.scale.set(0.16, 0.05, 0.16); dial.position.set(-0.25, 1.15, 0.31);
  const knob = add(CYL, lam({ color: C.ink }), radio); knob.rotation.x = Math.PI / 2; knob.scale.set(0.08, 0.06, 0.08); knob.position.set(0.3, 1.15, 0.31);
  // rug
  const rug = add(new THREE.CircleGeometry(1.8, 48), lam({ color: C.blue }), root, false); rug.rotation.x = -Math.PI / 2; rug.position.set(0.3, 0.01, -1.4); rug.scale.set(1.3, 0.8, 1);
  return { root, ceiling, solid, radio, couch, dial };
}

// ---------------- meteorite + fire trail ----------------
export type Meteor = { root: THREE.Group; rock: THREE.Mesh; trail: THREE.Group };
export function buildMeteor(): Meteor {
  const root = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 0.82 + 0.3 * rnd(Math.round(v.x * 7 + v.y * 13 + v.z * 29)); p.setXYZ(i, v.x * k, v.y * k * 0.9, v.z * k); }
  geo.computeVertexNormals();
  const rock = add(geo, phong({ color: "#4a4f5e", shininess: 12, flatShading: true }), root);
  const trail = new THREE.Group(); root.add(trail);
  for (const [r, l, col, z] of [[1.15, 5.5, C.red, 0], [0.85, 4.2, C.yellow, 0.01], [0.45, 2.6, C.paper, 0.02]] as const) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, l, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0.95 }));
    cone.rotation.z = Math.PI / 2; cone.position.set(l / 2 - 0.2, 0, z); cone.layers.set(NOINK); cone.renderOrder = -1 + z * 100; trail.add(cone);
  }
  trail.position.x = 0.3; // trail extends along +x behind the rock (rock flies toward -x)
  return { root, rock, trail };
}

// ---------------- the Moon ----------------
const craterTex = (w: number, n: number, repeat?: [number, number]) => canvas(w, w, (g) => {
  g.fillStyle = "#e9e1cf"; g.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) {
    const x = rnd(i, 1) * w, y = rnd(i, 2) * w, r = w * (0.015 + 0.07 * rnd(i, 3) ** 2);
    g.fillStyle = "#b9b3a6"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#cfc8b8"; g.beginPath(); g.arc(x + r * 0.15, y + r * 0.15, r * 0.75, 0, Math.PI * 2); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = Math.max(2, r * 0.08); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
}, repeat);
export function buildMoonSphere(radius = 30) {
  const m = add(new THREE.SphereGeometry(radius, 96, 64), lam({ map: craterTex(2048, 160) }), new THREE.Group(), false);
  return m;
}
export const moonFloorMat = () => lam({ map: craterTex(1024, 70, [3, 3]) });

// ---------------- lunar lander (toy) ----------------
export function buildLander(): THREE.Group {
  const g = new THREE.Group();
  const gold = phong({ color: C.yellow, shininess: 80, specular: new THREE.Color("#886622") });
  const body = add(new THREE.CylinderGeometry(0.9, 0.9, 0.8, 6), gold, g); body.position.y = 1.2;
  const tank = add(BALL, phong({ color: C.paper, shininess: 70 }), g); tank.scale.set(0.6, 0.45, 0.6); tank.position.y = 1.75;
  const flag = add(BOX, lam({ color: C.blue }), g); flag.scale.set(0.5, 0.3, 0.02); flag.position.set(0, 1.25, 0.8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, leg = add(CYL, lam({ color: C.ink }), g);
    leg.scale.set(0.05, 1.3, 0.05); leg.position.set(Math.cos(a) * 1.05, 0.55, Math.sin(a) * 1.05); leg.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    const pad = add(CYL, lam({ color: C.ink }), g); pad.scale.set(0.22, 0.05, 0.22); pad.position.set(Math.cos(a) * 1.35, 0.03, Math.sin(a) * 1.35);
  }
  const ant = add(CYL, lam({ color: C.red }), g); ant.scale.set(0.03, 0.7, 0.03); ant.position.set(0.3, 2.2, 0);
  return g;
}

// ---------------- tardigrade (water bear) character ----------------
export type Tardi = { root: THREE.Group; body: THREE.Group; legs: THREE.Object3D[]; face: THREE.Mesh; setFace: (e: FaceExpr, blink: number) => void };
/** chunky water bear ~1.6 m long (toy scale), faces +z; 4 segments, 8 stubby clawed legs, comic face */
export function buildTardigrade(color = "#f2c9a6"): Tardi {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = phong({ color, shininess: 30 });
  const segs = [0.62, 0.68, 0.66, 0.55];
  segs.forEach((r, i) => { const s = add(BALL, skin, body); s.scale.set(r * 1.05, r * 0.92, r * 0.8); s.position.set(0, r * 0.95, 0.55 - i * 0.5); });
  const head = add(BALL, skin, body); head.scale.set(0.55, 0.5, 0.48); head.position.set(0, 0.62, 0.95);
  const snout = add(BALL, phong({ color: "#e7b48d", shininess: 30 }), body); snout.scale.set(0.16, 0.13, 0.12); snout.position.set(0, 0.52, 1.4);
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.75, 1.5), faceMat);
  face.scale.set(0.56, 0.51, 0.49); face.position.copy(head.position); face.position.z += 0.003; body.add(face);
  const legs: THREE.Object3D[] = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.45, 0.42, 0.65 - i * 0.48); body.add(piv);
    const leg = add(new THREE.CapsuleGeometry(0.13, 0.18, 6, 14), skin, piv); leg.position.y = -0.2;
    for (const c of [-0.06, 0.06]) { const claw = add(new THREE.ConeGeometry(0.035, 0.14, 8), lam({ color: C.ink }), piv); claw.position.set(c, -0.4, 0.06); claw.rotation.x = 2.2; }
    legs.push(piv);
  }
  const setFace = (e: FaceExpr, blink: number) => { const t = faceTexture(e, blink, { style: "comic" }); if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; } };
  setFace("smile", 0);
  return { root, body, legs, face, setFace };
}

// ---------------- lab gas gun + sand target ----------------
export type Gun = { root: THREE.Group; flash: THREE.Mesh; target: THREE.Group; sand: THREE.Mesh };
export function buildGun(): Gun {
  const root = new THREE.Group();
  const blue = phong({ color: C.blue, shininess: 60 }), red = phong({ color: C.red, shininess: 50 });
  const barrel = add(CYL, blue, root); barrel.rotation.z = Math.PI / 2; barrel.scale.set(0.16, 5.0, 0.16); barrel.position.set(0, 1.3, 0);
  const pump = add(CYL, red, root); pump.rotation.z = Math.PI / 2; pump.scale.set(0.42, 1.6, 0.42); pump.position.set(-3.1, 1.3, 0);
  for (const x of [-3.6, -2.6]) { const band = add(CYL, lam({ color: C.yellow }), root); band.rotation.z = Math.PI / 2; band.scale.set(0.45, 0.12, 0.45); band.position.set(x, 1.3, 0); }
  const gauge = add(CYL, lam({ color: C.paper }), root); gauge.rotation.x = Math.PI / 2; gauge.scale.set(0.2, 0.08, 0.2); gauge.position.set(-3.1, 1.3, 0.44);
  for (const x of [-3.3, -0.8, 1.6]) { const st = add(BOX, lam({ color: C.ink }), root); st.scale.set(0.12, 1.25, 0.5); st.position.set(x, 0.62, 0); }
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: C.yellow, toneMapped: false }));
  flash.position.set(2.65, 1.3, 0); flash.layers.set(NOINK); root.add(flash);
  const target = new THREE.Group(); target.position.set(4.4, 0, 0); root.add(target);
  const tbox = add(BOX, phong({ color: C.paper, shininess: 20 }), target); tbox.scale.set(1.2, 1.6, 1.4); tbox.position.y = 0.8;
  const sand = add(BOX, lam({ color: C.yellow }), target); sand.scale.set(0.05, 1.2, 1.1); sand.position.set(-0.61, 0.9, 0);
  const ring = add(new THREE.TorusGeometry(0.3, 0.05, 10, 32), lam({ color: C.red }), target); ring.rotation.y = Math.PI / 2; ring.position.set(-0.64, 1.3, 0);
  return { root, flash, target, sand };
}

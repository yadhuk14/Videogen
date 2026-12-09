// Toon animals + props built from primitives (Theme C): a cat (walk / sit / tail), a mouse, an open cardboard box.
import * as THREE from "three";
import { lam, BOX, CYL, BALL, mesh, grp, flat } from "./build";
import { V3 } from "./kit";

const CONE = new THREE.ConeGeometry(1, 1, 4);

export type Cat = { root: THREE.Group; body: THREE.Group; head: THREE.Group; tail: THREE.Group; legs: THREE.Group[] };

/** toon cat facing +z, origin between the back paws; ~0.45 m tall standing */
export function makeCat(parent: THREE.Object3D, color = "#f39237", belly = "#fff1dc", stripe = "#c9621a"): Cat {
  const root = grp(parent);
  const body = grp(root, [0, 0.22, 0]);
  const torso = mesh(BALL, lam({ color }), body); torso.scale.set(0.17, 0.15, 0.3); torso.position.set(0, 0.03, 0.17);
  const bel = mesh(BALL, lam({ color: belly }), body); bel.scale.set(0.12, 0.1, 0.24); bel.position.set(0, -0.03, 0.19);
  for (let i = 0; i < 3; i++) { const s = mesh(BOX, lam({ color: stripe }), body); s.scale.set(0.3, 0.03, 0.045); s.position.set(0, 0.16, 0.05 + i * 0.11); s.rotation.x = 0.1; }
  const head = grp(body, [0, 0.19, 0.42]);
  const sk = mesh(BALL, lam({ color }), head); sk.scale.set(0.16, 0.14, 0.14);
  const muz = mesh(BALL, lam({ color: belly }), head); muz.scale.set(0.085, 0.055, 0.05); muz.position.set(0, -0.045, 0.11);
  const nose = mesh(BALL, flat("#ff7fa0"), head); nose.scale.set(0.022, 0.016, 0.014); nose.position.set(0, -0.012, 0.155);
  for (const s of [-1, 1]) {
    const ear = mesh(CONE, lam({ color }), head); ear.scale.set(0.065, 0.11, 0.045); ear.position.set(s * 0.09, 0.13, -0.01); ear.rotation.set(0, Math.PI / 4, s * -0.3);
    const eye = mesh(BALL, flat("#121212"), head); eye.scale.set(0.026, 0.038, 0.012); eye.position.set(s * 0.06, 0.02, 0.128);
    const hi = mesh(BALL, flat("#ffffff"), head); hi.scale.setScalar(0.009); hi.position.set(s * 0.06 + 0.008, 0.035, 0.14);
    for (const k of [-1, 1]) { const w = mesh(BOX, flat("#121212"), head); w.scale.set(0.11, 0.004, 0.004); w.position.set(s * 0.12, -0.04 + k * 0.012, 0.11); w.rotation.z = s * k * 0.15; }
  }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.08, 0.32], [0.08, 0.32], [-0.08, 0.02], [0.08, 0.02]]) {
    const g = grp(body, [x, 0, z]);
    const l = mesh(CYL, lam({ color }), g); l.scale.set(0.035, 0.22, 0.035); l.position.y = -0.11;
    const p = mesh(BALL, lam({ color: belly }), g); p.scale.set(0.045, 0.03, 0.055); p.position.set(0, -0.215, 0.015);
    legs.push(g);
  }
  const tail = grp(body, [0, 0.06, -0.1]);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.12), new THREE.Vector3(0, 0.3, -0.16), new THREE.Vector3(0.04, 0.42, -0.1)]);
  mesh(new THREE.TubeGeometry(curve, 24, 0.03, 8), lam({ color }), tail);
  return { root, body, head, tail, legs };
}

/** pose: walk phase (rad, advance ~0.5/frame), sit 0..1, tail wag, head yaw/nod */
export function poseCat(c: Cat, o: { walk?: number; walkAmt?: number; sit?: number; tail?: number; headYaw?: number; headNod?: number; crouch?: number }) {
  const sit = o.sit ?? 0, w = o.walk ?? 0, a = (o.walkAmt ?? 0) * (1 - sit), cr = o.crouch ?? 0;
  c.body.position.y = 0.22 - 0.09 * sit + 0.012 * a * Math.abs(Math.sin(w)) - 0.08 * cr;
  c.body.rotation.x = -0.75 * sit;
  c.legs.forEach((g, i) => {
    const front = i < 2, ph = w + (i % 2 ? Math.PI : 0) + (front ? 0 : Math.PI / 2);
    g.rotation.x = a * 0.55 * Math.sin(ph) + (front ? 0.75 * sit : -1.2 * sit);
    g.scale.y = front ? 1 + 0.75 * sit - 0.3 * cr : 1 - 0.3 * cr;
  });
  c.tail.rotation.z = o.tail ?? 0;
  c.tail.rotation.x = 0.5 * sit;
  c.head.rotation.set((o.headNod ?? 0) + 0.7 * sit, o.headYaw ?? 0, 0, "YXZ");
}

export type Mouse = { root: THREE.Group };
export function makeMouse(parent: THREE.Object3D, color = "#9aa0a8"): Mouse {
  const root = grp(parent);
  const b = mesh(BALL, lam({ color }), root); b.scale.set(0.07, 0.06, 0.11); b.position.y = 0.06;
  const h = mesh(BALL, lam({ color }), root); h.scale.set(0.05, 0.045, 0.06); h.position.set(0, 0.07, 0.11);
  for (const s of [-1, 1]) { const e = mesh(CYL, lam({ color: "#ffb3c6" }), root); e.rotation.x = Math.PI / 2; e.scale.set(0.035, 0.01, 0.035); e.position.set(s * 0.04, 0.12, 0.09); }
  const t = mesh(CYL, lam({ color: "#ffb3c6" }), root); t.rotation.x = Math.PI / 2 - 0.3; t.scale.set(0.008, 0.18, 0.008); t.position.set(0, 0.05, -0.17);
  return { root };
}

/** open-top cardboard box (w x h x d), flaps folded outward */
export function makeBox(parent: THREE.Object3D, at: V3, w = 0.8, h = 0.5, d = 0.7, color = "#c9935a") {
  const g = grp(parent, at);
  const dark = "#a8743f", th = 0.03;
  const bottom = mesh(BOX, lam({ color: dark }), g); bottom.scale.set(w, th, d); bottom.position.y = th / 2;
  for (const s of [-1, 1]) {
    const a = mesh(BOX, lam({ color }), g); a.scale.set(th, h, d); a.position.set(s * (w / 2), h / 2, 0);
    const b = mesh(BOX, lam({ color }), g); b.scale.set(w, h, th); b.position.set(0, h / 2, s * (d / 2));
    const fa = grp(g, [s * (w / 2), h, 0]); fa.rotation.z = -s * 2.0; const fm = mesh(BOX, lam({ color: dark }), fa); fm.scale.set(th, d * 0.45, d * 0.98); fm.position.y = d * 0.22;
    const fb = grp(g, [0, h, s * (d / 2)]); fb.rotation.x = s * 2.0; const fn = mesh(BOX, lam({ color: dark }), fb); fn.scale.set(w * 0.98, w * 0.4, th); fn.position.y = w * 0.2;
  }
  const tape = mesh(BOX, lam({ color: "#e8c37a" }), g); tape.scale.set(0.12, h * 0.7, th * 1.3); tape.position.set(0, h * 0.4, d / 2 + 0.003);
  return g;
}

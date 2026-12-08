// Small shared builders for Theme C shorts (materials, meshes, keyed camera with hard cuts, arrows, clouds, text sprites).
import * as THREE from "three";
import { twoTone } from "../videos/bridge/shade";
import { NOINK } from "../videos/bridge/ink";
import { Key, camKeys, V3 } from "./kit";
import { C } from "./c";

export const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
export const phong = (o: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(o), 0.6);
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), BALL = new THREE.SphereGeometry(1, 32, 20);
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
export const grp = (p: THREE.Object3D, at: V3 = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };
export const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const glass = (op = 0.25, color = "#cfe8ff") => new THREE.MeshPhongMaterial({ color, transparent: true, opacity: op, shininess: 140, specular: new THREE.Color("#ffffff"), depthWrite: false, side: THREE.DoubleSide });
export const flat = (color: string, op = 1) => new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
export const noInk = <T extends THREE.Object3D>(o: T) => { o.layers.set(NOINK); return o; };

/** keyed camera; two keys 1 frame apart = hard cut (hide it under a transition) */
export function camCut(K: Key[], f: number) {
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  if (K[i + 1].f - K[i].f <= 1 && f >= K[i + 1].f) return camKeys(K.slice(i + 1), f);
  return camKeys(K.slice(i), f);
}

/** flat extruded arrow pointing +y (length 1) */
export function arrow(color: string, depth = 0.06) {
  const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.12, 0.6); s.lineTo(0.3, 0.6); s.lineTo(0, 1.0); s.lineTo(-0.3, 0.6); s.lineTo(-0.12, 0.6); s.closePath();
  return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}

/** puffy toon cloud */
export function cloud(parent: THREE.Object3D, at: V3, s = 1, color = "#ffffff") {
  const cl = grp(parent, at); cl.scale.setScalar(s);
  for (const [cx, cy, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.8, -0.15, 0.55], [0.3, 0.4, 0.55]] as const) { const b = mesh(BALL, lam({ color }), cl); b.position.set(cx, cy, 0); b.scale.setScalar(r); }
  return cl;
}

/** canvas texture helper */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/** a flat sign with Bangers text (lit by nothing: always readable) */
export function textPlane(text: string, w: number, h: number, bg: string = C.paper, fg: string = C.ink, px = 120) {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = C.ink; g.lineWidth = 24; g.strokeRect(0, 0, 1024, Math.round(1024 * h / w));
    g.fillStyle = fg; g.font = `${px}px Bangers, Impact, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const lines = text.split("\n"); lines.forEach((l, i) => g.fillText(l, 512, (Math.round(1024 * h / w) / (lines.length + 1)) * (i + 1)));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  return m;
}

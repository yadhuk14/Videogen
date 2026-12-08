// Theme C reusable 3D set pieces: the SUNBURST STAGE (yellow rays behind the topic object + halftone floor), the hero
// stage for every reveal/payoff. Rays are a flat unlit disc (no ink, no light) that the shot rotates slowly.
import * as THREE from "three";
import { NOINK } from "../videos/bridge/ink";
import { twoTone } from "../videos/bridge/shade";
import { C } from "./c";

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};

export const raysTexture = (n = 18) => tex(1024, 1024, (g) => {
  g.fillStyle = C.yellow; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = C.ray;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = a0 + (Math.PI / n) * 0.9;
    g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + Math.cos(a0) * 800, 512 + Math.sin(a0) * 800); g.lineTo(512 + Math.cos(a1) * 800, 512 + Math.sin(a1) * 800); g.closePath(); g.fill();
  }
});

/** paper with blue halftone dots (design: "halftone floor") */
export const halftoneTexture = (bg: string = C.paper, dot: string = C.blue, repeat: [number, number] = [10, 10]) => tex(128, 128, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.fillStyle = dot;
  for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill(); }
  for (const [x, y] of [[96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
}, repeat);

export type Sunburst = { root: THREE.Group; rays: THREE.Mesh; floorMat: THREE.Material };
/** rays disc facing +z at `center`, radius r; plus a halftone floor material to swap onto any set's floor */
export function buildSunburst(center: [number, number, number], r = 12): Sunburst {
  const root = new THREE.Group();
  const rays = new THREE.Mesh(new THREE.CircleGeometry(r, 96), new THREE.MeshBasicMaterial({ map: raysTexture(), fog: false, toneMapped: false }));
  rays.position.set(...center); rays.layers.set(NOINK); root.add(rays);
  const floorMat = twoTone(new THREE.MeshLambertMaterial({ map: halftoneTexture() }));
  return { root, rays, floorMat };
}

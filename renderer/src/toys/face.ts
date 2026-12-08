// Painted toy faces: one Canvas2D texture per (expression, blink, skin, moustache) key, cached. Drawn on a 512x512
// canvas that maps onto the front cap of the head sphere (see rig.ts FACE_*): canvas centre = head equator, front.
// Our own face language (not the reference's): glossy oval eyes with a highlight dot, soft rounded brows, small
// rosy cheeks, toy-like mouths. The 14 expression names match the template's `Expr` so cast logic can be reused.
import * as THREE from "three";
import type { Expr } from "../videos/bridge/toon";

export const FACE_PX = 512;
const EYE = "#1d1a2e", BROW = "#3a2a2a", MOUTH = "#4a1622", TONGUE = "#e8707a", TOOTH = "#fffaf2";

type EyeK = "open" | "wide" | "happy" | "lid" | "squeeze" | "dazed" | "closed";
type MouthK = "line" | "smile" | "smileOpen" | "grin" | "laugh" | "o" | "O" | "frown" | "wavy" | "whistle" | "tongue";
type BrowK = "flat" | "up" | "down" | "worried" | "none";
const EXPR: Record<Expr, [EyeK, MouthK, BrowK]> = {
  neutral: ["open", "line", "flat"], stern: ["lid", "frown", "down"], grin: ["open", "grin", "up"], laugh: ["happy", "laugh", "up"],
  whistle: ["open", "whistle", "up"], nervous: ["open", "wavy", "worried"], shock: ["wide", "O", "up"], relief: ["happy", "smile", "flat"],
  relief_open: ["happy", "smileOpen", "up"], dazed: ["dazed", "wavy", "worried"], pained: ["squeeze", "frown", "worried"],
  smile: ["open", "smile", "flat"], smile_closed: ["happy", "smile", "flat"], lick: ["happy", "tongue", "up"],
};
export const EXPRESSIONS = Object.keys(EXPR) as Expr[];
/** Theme C adds three named comic faces (design file: Focused / Panic / Victory). Toy style maps them onto old ones. */
export type FaceExpr = Expr | "focused" | "panic" | "victory";
export type FaceStyle = "toy" | "comic";
const TOY_ALIAS: Record<string, Expr> = { focused: "stern", panic: "shock", victory: "laugh" };

const cache = new Map<string, THREE.CanvasTexture>();

export function faceTexture(expr: FaceExpr, blink: number, opts: { moustache?: string; cheek?: string; style?: FaceStyle } = {}) {
  const b = blink >= 0.75 ? 2 : blink >= 0.25 ? 1 : 0; // 0 open, 1 half, 2 shut
  const key = `${expr}|${b}|${opts.moustache ?? ""}|${opts.cheek ?? ""}|${opts.style ?? "toy"}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = cv.height = FACE_PX;
  const g = cv.getContext("2d")!;
  if (opts.style === "comic") drawComic(g, expr, b);
  else drawFace(g, EXPR[(TOY_ALIAS[expr] ?? expr) as Expr] ?? EXPR.neutral, b, opts);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

function drawFace(g: CanvasRenderingContext2D, [eye, mouth, brow]: [EyeK, MouthK, BrowK], blink: number, o: { moustache?: string; cheek?: string }) {
  const S = FACE_PX, ex = [S * 0.39, S * 0.61], ey = S * 0.47, my = S * 0.64;
  g.translate(S / 2, S / 2); g.scale(1.45, 1.45); g.translate(-S / 2, -S / 2); // big toy features
  g.lineCap = "round"; g.lineJoin = "round";
  // cheeks
  g.fillStyle = o.cheek ?? "rgba(240,110,120,0.32)";
  for (const x of [S * 0.31, S * 0.69]) { g.beginPath(); g.ellipse(x, S * 0.575, 24, 14, 0, 0, Math.PI * 2); g.fill(); }
  // eyes
  const shut = blink === 2 || eye === "closed";
  for (let i = 0; i < 2; i++) {
    const x = ex[i], side = i ? 1 : -1;
    g.strokeStyle = EYE; g.fillStyle = EYE; g.lineWidth = 11;
    if (shut || eye === "happy") {
      g.beginPath(); g.arc(x, ey + (eye === "happy" && !shut ? 10 : 4), 24, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      continue;
    }
    if (eye === "squeeze") {
      g.beginPath(); g.moveTo(x - 22 * side, ey - 16); g.lineTo(x + 18 * side, ey); g.lineTo(x - 22 * side, ey + 16); g.stroke();
      continue;
    }
    if (eye === "dazed") {
      g.lineWidth = 7; g.beginPath();
      for (let a = 0; a < 3 * Math.PI * 2; a += 0.2) { const r = 3 + a * 2.2; g.lineTo(x + Math.cos(a) * r, ey + Math.sin(a) * r); }
      g.stroke();
      continue;
    }
    const rx = eye === "wide" ? 24 : 19, ry = (eye === "wide" ? 34 : 28) * (blink === 1 ? 0.45 : 1);
    g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill();
    if (eye === "lid") { g.fillStyle = "rgba(0,0,0,0)"; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 26, ey - 10); g.lineTo(x + 26, ey - 10); g.stroke(); }
    // glossy highlight (our signature: the reference has none)
    g.fillStyle = "#ffffff";
    g.beginPath(); g.ellipse(x + 6, ey - ry * 0.38, rx * 0.34, ry * 0.26, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x - rx * 0.35, ey + ry * 0.4, rx * 0.14, 0, Math.PI * 2); g.fill();
  }
  // brows
  if (brow !== "none") {
    g.strokeStyle = BROW; g.lineWidth = 12;
    for (let i = 0; i < 2; i++) {
      const x = ex[i], side = i ? 1 : -1, y = ey - 52;
      const [inner, outer] = brow === "up" ? [-10, -4] : brow === "down" ? [10, -6] : brow === "worried" ? [-12, 6] : [0, 0];
      g.beginPath(); g.moveTo(x - 24 * side, y + inner); g.quadraticCurveTo(x, y - 6 + (inner + outer) / 2, x + 24 * side, y + outer); g.stroke();
    }
  }
  // moustache (under the nose line, above the mouth)
  if (o.moustache) {
    g.fillStyle = o.moustache;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(S / 2 + s * 26, my - 26, 30, 13, s * -0.25, 0, Math.PI * 2); g.fill(); }
  }
  // mouth
  const cx = S / 2;
  g.strokeStyle = MOUTH; g.fillStyle = MOUTH; g.lineWidth = 10;
  const open = (w: number, h: number, top = 0) => {
    g.beginPath(); g.moveTo(cx - w, my + top); g.quadraticCurveTo(cx, my + top + h * 2, cx + w, my + top); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = TONGUE; g.beginPath(); g.ellipse(cx, my + top + h * 1.15, w * 0.55, h * 0.45, 0, 0, Math.PI * 2); g.fill(); g.restore();
  };
  switch (mouth) {
    case "line": g.beginPath(); g.moveTo(cx - 22, my); g.lineTo(cx + 22, my); g.stroke(); break;
    case "smile": g.beginPath(); g.arc(cx, my - 22, 30, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); break;
    case "frown": g.beginPath(); g.arc(cx, my + 26, 26, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); break;
    case "smileOpen": open(34, 22); break;
    case "grin": open(46, 26, -4); g.fillStyle = TOOTH; g.fillRect(cx - 34, my - 4, 68, 12); break;
    case "laugh": open(52, 40, -8); break;
    case "o": g.beginPath(); g.ellipse(cx, my + 4, 12, 15, 0, 0, Math.PI * 2); g.fill(); break;
    case "O": g.beginPath(); g.ellipse(cx, my + 10, 24, 32, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = TONGUE; g.beginPath(); g.ellipse(cx, my + 28, 14, 10, 0, 0, Math.PI * 2); g.fill(); break;
    case "whistle": g.beginPath(); g.ellipse(cx + 10, my + 2, 9, 11, 0, 0, Math.PI * 2); g.fill(); break;
    case "wavy": g.beginPath(); g.moveTo(cx - 30, my);
      for (let i = 1; i <= 6; i++) g.lineTo(cx - 30 + i * 10, my + (i % 2 ? -7 : 7)); g.stroke(); break;
    case "tongue": g.beginPath(); g.arc(cx, my - 22, 30, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
      g.fillStyle = TONGUE; g.beginPath(); g.ellipse(cx + 10, my + 14, 13, 16, 0.2, 0, Math.PI * 2); g.fill(); break;
  }
}

// ---------------- Theme C comic faces (from TemplateC.dc.html "Kai's drawn faces") ----------------
// Ink #121212 only: thick angled brows, tall ink-oval eyes with a white dot, filled ink mouths. Panic: big white
// ringed eyes with small pupils, open O mouth and a blue sweat drop. Victory: happy arc eyes + filled grin.
const INK = "#121212", BLUE = "#1D4E89";
type CEye = "oval" | "ring" | "arc" | "dot";
type CMouth = "line" | "smile" | "grin" | "O" | "frown" | "wavy";
type CBrow = "angry" | "up" | "flat" | "worried" | "none";
const COMIC: Record<string, [CEye, CMouth, CBrow, boolean?]> = {
  neutral: ["oval", "line", "flat"], smile: ["oval", "smile", "flat"], smile_closed: ["arc", "smile", "flat"],
  focused: ["dot", "line", "angry"], stern: ["dot", "frown", "angry"], grin: ["oval", "grin", "up"],
  victory: ["arc", "grin", "up"], laugh: ["arc", "grin", "up"], relief: ["arc", "smile", "flat"], relief_open: ["arc", "grin", "up"],
  panic: ["ring", "O", "worried", true], shock: ["ring", "O", "up"], nervous: ["oval", "wavy", "worried", true],
  dazed: ["ring", "wavy", "worried"], pained: ["arc", "frown", "worried"], whistle: ["oval", "O", "up"], lick: ["arc", "smile", "up"],
};

function drawComic(g: CanvasRenderingContext2D, expr: string, blink: number) {
  const [eye, mouth, brow, sweat] = COMIC[expr] ?? COMIC.neutral;
  const S = FACE_PX, ex = [S * 0.385, S * 0.615], ey = S * 0.47, my = S * 0.645;
  g.translate(S / 2, S / 2); g.scale(1.45, 1.45); g.translate(-S / 2, -S / 2);
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
  const shut = blink === 2;
  for (let i = 0; i < 2; i++) {
    const x = ex[i];
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 10;
    if (shut || eye === "arc") { g.beginPath(); g.arc(x, ey + 12, 22, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); continue; }
    const half = blink === 1 ? 0.45 : 1;
    if (eye === "ring") {
      g.fillStyle = "#ffffff"; g.lineWidth = 8;
      g.beginPath(); g.ellipse(x, ey, 30, 30 * half, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(x, ey, 8, 0, Math.PI * 2); g.fill();
      continue;
    }
    if (eye === "dot") { g.beginPath(); g.ellipse(x, ey + 4, 12, 13 * half, 0, 0, Math.PI * 2); g.fill(); continue; }
    g.beginPath(); g.ellipse(x, ey, 15, 25 * half, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 4, ey - 9 * half, 5.5, 0, Math.PI * 2); g.fill();
  }
  if (brow !== "none") {
    g.strokeStyle = INK; g.lineWidth = 13;
    for (let i = 0; i < 2; i++) {
      const x = ex[i], side = i ? 1 : -1, y = ey - 50;
      const [inner, outer] = brow === "angry" ? [14, -8] : brow === "up" ? [-12, -2] : brow === "worried" ? [-14, 8] : [0, 0];
      g.beginPath(); g.moveTo(x - 26 * side, y + inner); g.lineTo(x + 26 * side, y + outer); g.stroke();
    }
  }
  const cx = S / 2;
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 11;
  switch (mouth) {
    case "line": g.beginPath(); g.moveTo(cx - 24, my); g.lineTo(cx + 24, my); g.stroke(); break;
    case "smile": g.beginPath(); g.moveTo(cx - 34, my - 6); g.quadraticCurveTo(cx, my + 34, cx + 34, my - 6); g.closePath(); g.fill(); break;
    case "grin": g.beginPath(); g.moveTo(cx - 46, my - 10); g.quadraticCurveTo(cx, my + 58, cx + 46, my - 10); g.closePath(); g.fill();
      g.fillStyle = "#D62839"; g.beginPath(); g.ellipse(cx, my + 20, 18, 8, 0, 0, Math.PI * 2); g.fill(); break;
    case "O": g.beginPath(); g.ellipse(cx, my + 10, 20, 27, 0, 0, Math.PI * 2); g.fill(); break;
    case "frown": g.beginPath(); g.arc(cx, my + 28, 26, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); break;
    case "wavy": g.beginPath(); g.moveTo(cx - 32, my);
      for (let i = 1; i <= 6; i++) g.lineTo(cx - 32 + i * 10.7, my + (i % 2 ? -8 : 8)); g.stroke(); break;
  }
  if (sweat) { // blue sweat drop at the temple
    const x = S * 0.79, y = S * 0.33;
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(x, y - 34); g.quadraticCurveTo(x + 24, y + 4, x, y + 12); g.quadraticCurveTo(x - 24, y + 4, x, y - 34); g.fill();
    g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(x - 5, y - 2, 4, 7, 0.3, 0, Math.PI * 2); g.fill();
  }
}
